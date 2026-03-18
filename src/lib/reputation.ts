import { prisma } from "@/lib/prisma";
import { REPUTATION_THRESHOLDS } from "@/lib/constants";

// ─── Reputation Point Values ───
const POINTS = {
  SUBMISSION_CREATED: 10,
  COMMENT_RECEIVED: 5,
  REACTION_ON_COMMENT: 2,
  COMMENT_RESOLVED: 15,
  SUBMISSION_RESOLVED: 25,
} as const;

/**
 * Award reputation when a user creates a new submission.
 */
export async function awardSubmissionCreated(authorId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: authorId },
      data: { reputation: { increment: POINTS.SUBMISSION_CREATED } },
    });
  });
}

/**
 * Award reputation to the submission author when they receive a comment.
 */
export async function awardCommentReceived(submissionAuthorId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: submissionAuthorId },
      data: { reputation: { increment: POINTS.COMMENT_RECEIVED } },
    });
  });
}

/**
 * Award reputation to the comment author when their comment receives a reaction.
 */
export async function awardReactionOnComment(commentAuthorId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: commentAuthorId },
      data: { reputation: { increment: POINTS.REACTION_ON_COMMENT } },
    });
  });
}

/**
 * Award reputation to the comment author when their comment is marked as resolved.
 */
export async function awardCommentResolved(commentAuthorId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: commentAuthorId },
      data: { reputation: { increment: POINTS.COMMENT_RESOLVED } },
    });
  });
}

/**
 * Award reputation to the submission author when their submission is resolved.
 */
export async function awardSubmissionResolved(submissionAuthorId: string): Promise<void> {
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: submissionAuthorId },
      data: { reputation: { increment: POINTS.SUBMISSION_RESOLVED } },
    });
  });
}

/**
 * Returns a badge title based on the user's reputation score.
 */
export function getBadge(reputation: number): string {
  if (reputation >= REPUTATION_THRESHOLDS.MENTOR) return "Mentor";
  if (reputation >= REPUTATION_THRESHOLDS.SPECIALIST) return "Especialista";
  if (reputation >= REPUTATION_THRESHOLDS.REVIEWER) return "Revisor";
  return "Novato";
}
