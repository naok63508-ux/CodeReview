import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { awardSubmissionCreated } from "@/lib/reputation";
import {
  LANGUAGES,
  FEED_PAGE_SIZE,
  FEED_CACHE_TTL_SECONDS,
  TITLE_MIN_LENGTH,
  TITLE_MAX_LENGTH,
  MIN_CODE_LENGTH,
  MAX_CODE_LENGTH,
  MAX_TAGS,
} from "@/lib/constants";
import type { SubmissionWithAuthor } from "@/types";

// ─── Zod Schemas ───

const createSubmissionSchema = z.object({
  title: z.string().min(TITLE_MIN_LENGTH).max(TITLE_MAX_LENGTH),
  description: z.string().optional(),
  code: z.string().min(MIN_CODE_LENGTH).max(MAX_CODE_LENGTH),
  language: z.enum(LANGUAGES),
  tags: z.array(z.string()).max(MAX_TAGS).optional(),
});

// ─── Cache Key ───

const FEED_CACHE_KEY = "feed:submissions:recent:page1";

// ─── GET — Feed paginado cursor-based ───

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const cursor = searchParams.get("cursor");
    const language = searchParams.get("language");
    const status = searchParams.get("status");
    const tag = searchParams.get("tag");
    const sort = searchParams.get("sort") ?? "recent";

    // Cache first page of sort=recent (no filters)
    const isFirstPageRecent =
      sort === "recent" && !cursor && !language && !status && !tag;

    if (isFirstPageRecent) {
      const cached = await redis.get<{ submissions: SubmissionWithAuthor[]; nextCursor: string | null }>(
        FEED_CACHE_KEY
      );
      if (cached) {
        return NextResponse.json({ data: cached });
      }
    }

    // Build where clause
    const where: Record<string, unknown> = {};
    if (language) where.language = language;
    if (status) where.status = status;
    if (tag) {
      where.tags = { some: { name: tag } };
    }

    // Build orderBy
    const orderBy =
      sort === "popular"
        ? [{ reactions: { _count: "desc" as const } }, { createdAt: "desc" as const }]
        : [{ createdAt: "desc" as const }];

    const submissions = await prisma.submission.findMany({
      take: FEED_PAGE_SIZE + 1,
      ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
      where,
      orderBy,
      include: {
        author: {
          select: { id: true, username: true, name: true, avatarUrl: true, reputation: true },
        },
        tags: true,
        _count: { select: { comments: true, reactions: true } },
      },
    });

    let nextCursor: string | null = null;
    if (submissions.length > FEED_PAGE_SIZE) {
      const nextItem = submissions.pop()!;
      nextCursor = nextItem.id;
    }

    const result = { submissions, nextCursor };

    // Cache first page
    if (isFirstPageRecent) {
      await redis.set(FEED_CACHE_KEY, result, { ex: FEED_CACHE_TTL_SECONDS });
    }

    return NextResponse.json({ data: result });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch submissions", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── POST — Criar submission ───

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const { title, description, code, language, tags } = parsed.data;

    const submission = await prisma.submission.create({
      data: {
        title,
        description: description ?? "",
        code,
        language,
        authorId: session.user.id,
        ...(tags && tags.length > 0
          ? {
              tags: {
                connectOrCreate: tags.map((tagName) => ({
                  where: { name: tagName },
                  create: { name: tagName },
                })),
              },
            }
          : {}),
      },
      include: {
        author: {
          select: { id: true, username: true, name: true, avatarUrl: true, reputation: true },
        },
        tags: true,
        _count: { select: { comments: true, reactions: true } },
      },
    });

    // Fire async AI analysis (no await)
    const baseUrl = request.nextUrl.origin;
    fetch(`${baseUrl}/api/ai/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        cookie: request.headers.get("cookie") ?? "",
      },
      body: JSON.stringify({ submissionId: submission.id }),
    }).catch(() => {
      /* intentionally swallowed — async fire-and-forget */
    });

    // Invalidate feed cache
    await redis.del(FEED_CACHE_KEY);

    // Award reputation
    await awardSubmissionCreated(session.user.id);

    return NextResponse.json({ data: submission }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to create submission", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
