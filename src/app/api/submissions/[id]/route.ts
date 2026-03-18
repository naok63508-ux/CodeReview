import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardSubmissionResolved } from "@/lib/reputation";
import type { ReactionType } from "@prisma/client";

// ─── Zod Schemas ───

const patchSubmissionSchema = z.object({
  title: z.string().min(5).max(100).optional(),
  description: z.string().optional(),
  status: z.enum(["OPEN", "IN_REVIEW", "RESOLVED", "CLOSED"]).optional(),
});

type RouteParams = { params: { id: string } };

// ─── GET — Submission completa ───

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();
    const userId = session?.user?.id ?? null;

    const submission = await prisma.submission.findUnique({
      where: { id: params.id },
      include: {
        author: {
          select: { id: true, username: true, name: true, avatarUrl: true, reputation: true },
        },
        tags: true,
        comments: {
          where: { parentId: null },
          orderBy: { createdAt: "asc" },
          include: {
            author: {
              select: { id: true, username: true, name: true, avatarUrl: true },
            },
            reactions: true,
            replies: {
              orderBy: { createdAt: "asc" },
              include: {
                author: {
                  select: { id: true, username: true, name: true, avatarUrl: true },
                },
                reactions: true,
              },
            },
          },
        },
        reactions: true,
      },
    });

    if (!submission) {
      return NextResponse.json(
        { error: { message: "Submission not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    // Group reactions by type with count and hasReacted
    const reactionCounts = Object.values(
      submission.reactions.reduce(
        (acc, reaction) => {
          const key = reaction.type;
          if (!acc[key]) {
            acc[key] = { type: key, count: 0, hasReacted: false };
          }
          acc[key].count += 1;
          if (userId && reaction.userId === userId) {
            acc[key].hasReacted = true;
          }
          return acc;
        },
        {} as Record<ReactionType, { type: ReactionType; count: number; hasReacted: boolean }>
      )
    );

    const { reactions: _reactions, ...submissionData } = submission;

    return NextResponse.json({
      data: {
        ...submissionData,
        reactionCounts,
      },
    });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch submission", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── PATCH — Editar submission (apenas autor) ───

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const submission = await prisma.submission.findUnique({
      where: { id: params.id },
      select: { authorId: true, status: true },
    });

    if (!submission) {
      return NextResponse.json(
        { error: { message: "Submission not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    if (submission.authorId !== session.user.id) {
      return NextResponse.json(
        { error: { message: "Only the author can edit this submission", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = patchSubmissionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const updated = await prisma.submission.update({
      where: { id: params.id },
      data: parsed.data,
      include: {
        author: {
          select: { id: true, username: true, name: true, avatarUrl: true, reputation: true },
        },
        tags: true,
        _count: { select: { comments: true, reactions: true } },
      },
    });

    // Award reputation if status changed to RESOLVED
    if (parsed.data.status === "RESOLVED" && submission.status !== "RESOLVED") {
      await awardSubmissionResolved(session.user.id);
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to update submission", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── DELETE — Deletar submission (apenas autor) ───

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const submission = await prisma.submission.findUnique({
      where: { id: params.id },
      select: { authorId: true },
    });

    if (!submission) {
      return NextResponse.json(
        { error: { message: "Submission not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    if (submission.authorId !== session.user.id) {
      return NextResponse.json(
        { error: { message: "Only the author can delete this submission", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    await prisma.submission.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ data: { deleted: true } });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to delete submission", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
