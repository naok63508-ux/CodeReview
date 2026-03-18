import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ReviewClient } from "./review-client";

type RouteParams = { params: { id: string } };

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const submission = await prisma.submission.findUnique({
    where: { id: params.id },
    include: { author: { select: { name: true, username: true } } },
  });

  if (!submission) return { title: "Não encontrado" };

  const name = submission.author.name || submission.author.username;
  return {
    title: submission.title,
    description: `Revisão de código submetido por ${name}`,
    openGraph: {
      title: `${submission.title} | Codeflow`,
      description: `Ajude ${name} a revisar seu código na linguagem ${submission.language}.`,
    },
  };
}

export default async function ReviewPage({ params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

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
          author: { select: { id: true, username: true, name: true, avatarUrl: true } },
          reactions: true,
          replies: {
            orderBy: { createdAt: "asc" },
            include: {
              author: { select: { id: true, username: true, name: true, avatarUrl: true } },
              reactions: true,
            },
          },
        },
      },
      reactions: true,
    },
  });

  if (!submission) {
    notFound();
  }

  // Pre-calculate ReactionCounts just like the API responses
  const reactionCounts = Object.values(
    submission.reactions.reduce(
      (acc, reaction) => {
        const key = reaction.type;
        if (!acc[key]) {
          acc[key] = { type: key, count: 0, hasReacted: false };
        }
        acc[key].count += 1;
        if (session.user?.id && reaction.userId === session.user.id) {
          acc[key].hasReacted = true;
        }
        return acc;
      },
      {} as Record<string, any>
    )
  );

  const { reactions, ...submissionData } = submission;

  return (
    <ReviewClient 
      submission={{ ...submissionData, reactionCounts } as any} 
      currentUserId={session.user.id} 
    />
  );
}
