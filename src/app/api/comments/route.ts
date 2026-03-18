import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusher } from "@/lib/pusher";
import { awardCommentReceived } from "@/lib/reputation";

// ─── Zod Schema ───

const createCommentSchema = z.object({
  submissionId: z.string(),
  body: z.string().min(1),
  lineStart: z.number().int().positive().optional(),
  lineEnd: z.number().int().positive().optional(),
  parentId: z.string().optional(),
  fileVersionId: z.string().optional(),
});

// ─── POST — Criar comentário ───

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
    const parsed = createCommentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const { submissionId, body: commentBody, lineStart, lineEnd, parentId, fileVersionId } = parsed.data;

    let targetCode = "";
    let targetAuthorId = "";
    let eventChannel = "";

    if (fileVersionId) {
      const fileVersion = await prisma.fileVersion.findUnique({
        where: { id: fileVersionId },
        select: { code: true, authorId: true, file: { select: { projectId: true } } },
      });

      if (!fileVersion) {
        return NextResponse.json(
          { error: { message: "File version not found", code: "NOT_FOUND" } },
          { status: 404 }
        );
      }
      targetCode = fileVersion.code;
      targetAuthorId = fileVersion.authorId;
      eventChannel = `private-project-${fileVersion.file.projectId}`;
    } else {
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        select: { code: true, authorId: true },
      });

      if (!submission) {
        return NextResponse.json(
          { error: { message: "Submission not found", code: "NOT_FOUND" } },
          { status: 404 }
        );
      }
      targetCode = submission.code;
      targetAuthorId = submission.authorId;
      eventChannel = `private-submission-${submissionId}`;
    }

    // Validate line references against code
    const totalLines = targetCode.split("\n").length;

    if (lineStart !== undefined && lineStart > totalLines) {
      return NextResponse.json(
        { error: { message: `lineStart exceeds total lines (${totalLines})`, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    if (lineEnd !== undefined && lineEnd > totalLines) {
      return NextResponse.json(
        { error: { message: `lineEnd exceeds total lines (${totalLines})`, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    if (lineStart !== undefined && lineEnd !== undefined && lineStart > lineEnd) {
      return NextResponse.json(
        { error: { message: "lineStart must be less than or equal to lineEnd", code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    // Validate nesting depth (max 1 level — parentId cannot be a child of another comment)
    if (parentId) {
      const parentComment = await prisma.comment.findUnique({
        where: { id: parentId },
        select: { parentId: true, submissionId: true },
      });

      if (!parentComment) {
        return NextResponse.json(
          { error: { message: "Parent comment not found", code: "NOT_FOUND" } },
          { status: 404 }
        );
      }

      if (parentComment.submissionId !== submissionId) {
        return NextResponse.json(
          { error: { message: "Parent comment belongs to a different submission", code: "VALIDATION_ERROR" } },
          { status: 400 }
        );
      }

      if (parentComment.parentId !== null) {
        return NextResponse.json(
          { error: { message: "Cannot reply to a reply (maximum 1 level of nesting)", code: "VALIDATION_ERROR" } },
          { status: 400 }
        );
      }
    }

    // Create comment
    const comment = await prisma.comment.create({
      data: {
        body: commentBody,
        lineStart: lineStart ?? null,
        lineEnd: lineEnd ?? null,
        authorId: session.user.id,
        submissionId,
        parentId: parentId ?? null,
        fileVersionId: fileVersionId ?? null,
      },
      include: {
        author: {
          select: { id: true, username: true, name: true, avatarUrl: true },
        },
      },
    });

    // Publish Pusher event
    await pusher.trigger(eventChannel, "comment:new", comment);

    // Award reputation to author (if commenter is not the author)
    if (targetAuthorId !== session.user.id) {
      await awardCommentReceived(targetAuthorId);
    }

    return NextResponse.json({ data: comment }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to create comment", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
