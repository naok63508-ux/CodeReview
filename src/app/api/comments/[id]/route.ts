import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusher } from "@/lib/pusher";
import { awardCommentResolved } from "@/lib/reputation";

// ─── Zod Schema ───

const patchCommentSchema = z.object({
  body: z.string().min(1).optional(),
  isResolved: z.boolean().optional(),
});

type RouteParams = { params: { id: string } };

// ─── PATCH — Editar comentário ───

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const comment = await prisma.comment.findUnique({
      where: { id: params.id },
      include: {
        submission: { select: { authorId: true } },
      },
    });

    if (!comment) {
      return NextResponse.json(
        { error: { message: "Comment not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = patchCommentSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const updateData: Record<string, unknown> = {};

    // Body — only the comment author can edit
    if (parsed.data.body !== undefined) {
      if (comment.authorId !== session.user.id) {
        return NextResponse.json(
          { error: { message: "Only the comment author can edit the body", code: "FORBIDDEN" } },
          { status: 403 }
        );
      }
      updateData.body = parsed.data.body;
    }

    // isResolved — only the submission author can toggle
    if (parsed.data.isResolved !== undefined) {
      if (comment.submission.authorId !== session.user.id) {
        return NextResponse.json(
          { error: { message: "Only the submission author can resolve comments", code: "FORBIDDEN" } },
          { status: 403 }
        );
      }
      updateData.isResolved = parsed.data.isResolved;
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { error: { message: "No valid fields to update", code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const updated = await prisma.comment.update({
      where: { id: params.id },
      data: updateData,
      include: {
        author: {
          select: { id: true, username: true, name: true, avatarUrl: true },
        },
      },
    });

    // If resolved, award reputation and publish event
    if (parsed.data.isResolved === true && !comment.isResolved) {
      await awardCommentResolved(comment.authorId);
      await pusher.trigger(
        `private-submission-${comment.submissionId}`,
        "comment:resolved",
        updated
      );
    }

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to update comment", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── DELETE — Deletar comentário ───

export async function DELETE(_request: NextRequest, { params }: RouteParams) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const comment = await prisma.comment.findUnique({
      where: { id: params.id },
      include: {
        submission: { select: { authorId: true } },
      },
    });

    if (!comment) {
      return NextResponse.json(
        { error: { message: "Comment not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    // Author of the comment OR author of the submission can delete
    const isCommentAuthor = comment.authorId === session.user.id;
    const isSubmissionAuthor = comment.submission.authorId === session.user.id;

    if (!isCommentAuthor && !isSubmissionAuthor) {
      return NextResponse.json(
        { error: { message: "Only the comment or submission author can delete this comment", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    await prisma.comment.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ data: { deleted: true } });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to delete comment", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
