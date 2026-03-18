import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { Ratelimit } from "@upstash/ratelimit";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { pusher } from "@/lib/pusher";
import { analyzeCode } from "@/lib/gemini";
import { AI_RATE_LIMIT_PER_HOUR, AI_CACHE_DURATION_MS } from "@/lib/constants";

// ─── Rate Limiter ───

const ratelimit = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(AI_RATE_LIMIT_PER_HOUR, "1 h"),
  prefix: "ratelimit:ai",
});

// ─── Zod Schema ───

const analyzeSchema = z.object({
  submissionId: z.string().optional(),
  fileVersionId: z.string().optional(),
}).refine(data => data.submissionId || data.fileVersionId, {
  message: "Either submissionId or fileVersionId is required",
});

// ─── POST — AI Code Analysis ───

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
    const parsed = analyzeSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const { submissionId, fileVersionId } = parsed.data;

    let targetId: string;
    let code: string;
    let language: string;
    let aiAnalysis: string | null;
    let aiAnalyzedAt: Date | null;
    let projectId: string | null = null;

    if (submissionId) {
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        select: { id: true, code: true, language: true, aiAnalysis: true, aiAnalyzedAt: true },
      });

      if (!submission) {
        return NextResponse.json(
          { error: { message: "Submission not found", code: "NOT_FOUND" } },
          { status: 404 }
        );
      }
      targetId = submissionId;
      code = submission.code;
      language = submission.language;
      aiAnalysis = submission.aiAnalysis;
      aiAnalyzedAt = submission.aiAnalyzedAt;
    } else if (fileVersionId) {
      const fileVersion = await prisma.fileVersion.findUnique({
        where: { id: fileVersionId },
        select: { 
          id: true, 
          code: true, 
          aiAnalysis: true, 
          aiAnalyzedAt: true,
          file: {
            select: {
              projectId: true,
              project: { select: { language: true } }
            }
          }
        },
      });

      if (!fileVersion) {
        return NextResponse.json(
          { error: { message: "FileVersion not found", code: "NOT_FOUND" } },
          { status: 404 }
        );
      }
      targetId = fileVersionId;
      code = fileVersion.code;
      language = fileVersion.file.project.language;
      aiAnalysis = fileVersion.aiAnalysis;
      aiAnalyzedAt = fileVersion.aiAnalyzedAt;
      projectId = fileVersion.file.projectId;
    } else {
      return NextResponse.json({ error: { message: "Invalid payload" } }, { status: 400 });
    }

    // Return cached analysis if less than 24h old
    if (
      aiAnalysis &&
      aiAnalyzedAt &&
      Date.now() - aiAnalyzedAt.getTime() < AI_CACHE_DURATION_MS
    ) {
      return NextResponse.json({ data: { analysis: aiAnalysis } });
    }

    // Rate limit check
    const { success: withinLimit } = await ratelimit.limit(session.user.id);

    if (!withinLimit) {
      return NextResponse.json(
        { error: { message: "Rate limit exceeded. Try again later.", code: "RATE_LIMITED" } },
        { status: 429 }
      );
    }

    // Call Gemini AI
    const analysis = await analyzeCode(code, language);

    // Save result and publish event
    if (submissionId) {
      await prisma.submission.update({
        where: { id: submissionId },
        data: {
          aiAnalysis: analysis,
          aiAnalyzedAt: new Date(),
        },
      });
      await pusher.trigger(`private-submission-${submissionId}`, "ai:ready", {
        submissionId,
        analysis,
      });
    } else if (fileVersionId && projectId) {
      await prisma.fileVersion.update({
        where: { id: fileVersionId },
        data: {
          aiAnalysis: analysis,
          aiAnalyzedAt: new Date(),
        },
      });
      await pusher.trigger(`private-project-${projectId}`, "ai:ready", {
        fileVersionId,
        analysis,
      });
    }

    return NextResponse.json({ data: { analysis } });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to analyze code", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
