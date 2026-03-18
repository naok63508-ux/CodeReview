import { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { redis } from "@/lib/redis";
import { FEED_PAGE_SIZE } from "@/lib/constants";
import { FeedClient } from "@/components/feed-client";
import type { SubmissionWithAuthor } from "@/types";

export const metadata: Metadata = {
  title: "Feed",
};

export default async function FeedPage() {
  const FEED_CACHE_KEY = "feed:submissions:recent:page1";
  
  let data: { submissions: SubmissionWithAuthor[]; nextCursor: string | null } | null = await redis.get(FEED_CACHE_KEY);

  if (!data) {
    const submissions = await prisma.submission.findMany({
      take: FEED_PAGE_SIZE + 1,
      orderBy: [{ createdAt: "desc" }],
      include: {
        author: {
          select: { id: true, username: true, name: true, avatarUrl: true, reputation: true },
        },
        tags: true,
        _count: { select: { comments: true, reactions: true } },
      },
    }) as SubmissionWithAuthor[];

    let nextCursor: string | null = null;
    if (submissions.length > FEED_PAGE_SIZE) {
      const nextItem = submissions.pop()!;
      nextCursor = nextItem.id;
    }

    data = { submissions, nextCursor };
    // Set cache just like API
    await redis.set(FEED_CACHE_KEY, data, { ex: 30 });
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-primary bg-primary/10 border border-primary/20 rounded-full px-3 py-1 mb-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
          </span>
          Atualizando em tempo real
        </div>
        <h1 className="text-3xl font-bold tracking-tight">Feed de Revisão</h1>
        <p className="text-muted-foreground">Veja os códigos submetidos recentemente e ajude a comunidade.</p>
      </div>
      <FeedClient initialData={data} />
    </div>
  );
}
