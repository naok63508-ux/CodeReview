import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getBadge } from "@/lib/reputation";
import { FEED_PAGE_SIZE } from "@/lib/constants";

type RouteParams = { params: { username: string } };

const LATEST_SUBMISSIONS_LIMIT = 5;

// ─── GET — Perfil público ───

export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const user = await prisma.user.findUnique({
      where: { username: params.username },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        avatarUrl: true,
        bio: true,
        reputation: true,
        createdAt: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: { message: "User not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    // Fetch latest submissions
    const submissions = await prisma.submission.findMany({
      where: { authorId: user.id },
      orderBy: { createdAt: "desc" },
      take: LATEST_SUBMISSIONS_LIMIT,
      include: {
        tags: true,
        _count: { select: { comments: true, reactions: true } },
      },
    });

    // Aggregate stats
    const [totalSubmissions, totalComments, totalReactionsReceived] = await Promise.all([
      prisma.submission.count({ where: { authorId: user.id } }),
      prisma.comment.count({ where: { authorId: user.id } }),
      prisma.reaction.count({
        where: {
          OR: [
            { submission: { authorId: user.id } },
            { comment: { authorId: user.id } },
          ],
        },
      }),
    ]);

    return NextResponse.json({
      data: {
        ...user,
        badge: getBadge(user.reputation),
        submissions,
        stats: {
          totalSubmissions,
          totalComments,
          totalReactionsReceived,
        },
      },
    });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch user profile", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
