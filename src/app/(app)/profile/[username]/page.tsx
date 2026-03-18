import { Metadata } from "next";
import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getBadge } from "@/lib/reputation";
import { UserAvatar } from "@/components/user-avatar";
import { ReputationBadge } from "@/components/reputation-badge";
import { SubmissionCard } from "@/components/submission-card";
import { EditBioDialog } from "./edit-bio-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, MessageSquare, PlusCircle } from "lucide-react";
import type { SubmissionWithAuthor } from "@/types";

type RouteParams = { params: { username: string } };

export async function generateMetadata({ params }: RouteParams): Promise<Metadata> {
  const user = await prisma.user.findUnique({
    where: { username: params.username },
    select: { name: true, username: true, bio: true }
  });

  if (!user) return { title: "Usuário não encontrado" };

  const displayName = user.name || user.username;
  return {
    title: `${displayName} (@${user.username})`,
    description: user.bio || `Perfil de ${displayName} no Codeflow.`,
  };
}

export default async function ProfilePage({ params }: RouteParams) {
  const session = await auth();

  const user = await prisma.user.findUnique({
    where: { username: params.username },
    include: {
      submissions: {
        take: 6,
        orderBy: { createdAt: "desc" },
        include: {
          author: { select: { id: true, name: true, username: true, avatarUrl: true, reputation: true } },
          tags: true,
          _count: { select: { comments: true, reactions: true } }
        }
      },
      _count: {
        select: { submissions: true, comments: true }
      }
    }
  });

  if (!user) notFound();

  // Aggregate Reactions Received
  const reactionsReceived = await prisma.reaction.count({
    where: {
      OR: [
        { submission: { authorId: user.id } },
        { comment: { authorId: user.id } }
      ]
    }
  });

  const isCurrentUser = session?.user?.id === user.id;

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Profile Section */}
      <div className="flex flex-col md:flex-row items-start md:items-center gap-6 p-8 bg-card border rounded-xl shadow-sm relative">
        <div className="w-24 h-24 text-4xl">
          <UserAvatar url={user.avatarUrl} name={user.name} />
        </div>
        
        <div className="flex-1 space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-bold tracking-tight">{user.name || user.username}</h1>
            <ReputationBadge reputation={user.reputation} />
          </div>
          <p className="text-muted-foreground font-medium">@{user.username}</p>
          
          <div className="pt-2 text-sm max-w-2xl text-foreground">
            {user.bio ? (
              <p>{user.bio}</p>
            ) : (
              <p className="italic text-muted-foreground">Este usuário ainda não adicionou uma biografia.</p>
            )}
          </div>
        </div>

        {/* Bio Edit Action */}
        <div className="absolute top-6 right-6 md:relative md:top-0 md:right-0">
          {isCurrentUser && (
            <EditBioDialog currentBio={user.bio || ""} />
          )}
        </div>
      </div>

      {/* Statistics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Submissions Totais</CardTitle>
            <PlusCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{user._count.submissions}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Comentários Realizados</CardTitle>
            <MessageSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{user._count.comments}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reações Recebidas</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reactionsReceived}</div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Submissions */}
      <div className="space-y-4">
        <h2 className="text-xl font-bold border-b pb-2">Submissions Recentes</h2>
        
        {user.submissions.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground border rounded-lg bg-muted/20">
            Nenhuma submission realizada ainda.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {user.submissions.map((sub: any) => (
              <SubmissionCard key={sub.id} submission={sub} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
