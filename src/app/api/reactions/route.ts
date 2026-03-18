import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusher } from "@/lib/pusher";
import { awardReactionOnComment } from "@/lib/reputation";

// ─── Zod Schema ───

const createReactionSchema = z
  .object({
    type: z.enum(["THUMBS_UP", "THUMBS_DOWN", "HEART", "FIRE", "EYES"]),
    submissionId: z.string().optional(),
    commentId: z.string().optional(),
  })
  .refine(
    (data) =>
      (data.submissionId && !data.commentId) || (!data.submissionId && data.commentId),
    { message: "Provide exactly one of submissionId or commentId" }
  );

// ─── POST — Toggle reaction ───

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
    const parsed = createReactionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const { type, submissionId, commentId } = parsed.data;
    let reacted: boolean;

    if (submissionId) {
      // Check submission exists
      const submission = await prisma.submission.findUnique({
        where: { id: submissionId },
        select: { id: true },
      });

      if (!submission) {
        return NextResponse.json(
          { error: { message: "Submission not found", code: "NOT_FOUND" } },
          { status: 404 }
        );
      }

      // Toggle: find existing reaction
      const existing = await prisma.reaction.findUnique({
        where: {
          userId_submissionId_type: {
            userId: session.user.id,
            submissionId,
            type,
          },
        },
      });

      if (existing) {
        await prisma.reaction.delete({ where: { id: existing.id } });
        reacted = false;
      } else {
        await prisma.reaction.create({
          data: { type, userId: session.user.id, submissionId },
        });
        reacted = true;
      }

      // Get updated count
      const count = await prisma.reaction.count({
        where: { submissionId, type },
      });

      // Publish Pusher event
      await pusher.trigger(`private-submission-${submissionId}`, "reaction:update", {
        type,
        count,
        submissionId,
      });

      return NextResponse.json({ data: { reacted, count } });
    } else {
      // commentId branch
      const comment = await prisma.comment.findUnique({
        where: { id: commentId! },
        select: { id: true, authorId: true, submissionId: true },
      });

      if (!comment) {
        return NextResponse.json(
          { error: { message: "Comment not found", code: "NOT_FOUND" } },
          { status: 404 }
        );
      }

      // Toggle: find existing reaction
      const existing = await prisma.reaction.findUnique({
        where: {
          userId_commentId_type: {
            userId: session.user.id,
            commentId: commentId!,
            type,
          },
        },
      });

      if (existing) {
        await prisma.reaction.delete({ where: { id: existing.id } });
        reacted = false;
      } else {
        await prisma.reaction.create({
          data: { type, userId: session.user.id, commentId: commentId! },
        });
        reacted = true;

        // Award reputation to comment author (if reactor is not the author)
        if (comment.authorId !== session.user.id) {
          await awardReactionOnComment(comment.authorId);
        }
      }

      // Get updated count
      const count = await prisma.reaction.count({
        where: { commentId: commentId!, type },
      });

      // Publish Pusher event
      await pusher.trigger(`private-submission-${comment.submissionId}`, "reaction:update", {
        type,
        count,
        commentId,
      });

      return NextResponse.json({ data: { reacted, count } });
    }
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to toggle reaction", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
