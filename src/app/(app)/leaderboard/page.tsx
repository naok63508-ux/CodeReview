import { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { UserAvatar } from "@/components/user-avatar";
import { ReputationBadge } from "@/components/reputation-badge";
import { Trophy, Medal, Award } from "lucide-react";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "Rank dos usuários mais colaborativos do Codeflow.",
};

export const revalidate = 300; // 5 minutes cache invalidation

// Helper for top 3 visual distinctions
function getRankIcon(rank: number) {
  if (rank === 1) return <Trophy className="w-6 h-6 text-yellow-500 fill-yellow-500/20" />;
  if (rank === 2) return <Medal className="w-6 h-6 text-slate-400 fill-slate-400/20" />;
  if (rank === 3) return <Award className="w-6 h-6 text-amber-700 fill-amber-700/20" />;
  return <span className="font-bold text-lg text-muted-foreground px-2">{rank}º</span>;
}

export default async function LeaderboardPage() {
  const session = await auth();
  const currentUserId = session?.user?.id;

  // Retrieve descending by reputation
  const topUsers = await prisma.user.findMany({
    take: 50,
    orderBy: { reputation: "desc" },
    select: {
      id: true,
      name: true,
      username: true,
      avatarUrl: true,
      reputation: true,
      _count: {
        select: { submissions: true, comments: true }
      }
    }
  });

  // Check if current user is within the top 50
  const currentUserRankIndex = topUsers.findIndex(u => u.id === currentUserId);
  let currentUserData = null;
  let currentUserRank = -1;

  if (currentUserId && currentUserRankIndex === -1) {
    // Current user is outside the top 50, find their absolute rank
    const user = await prisma.user.findUnique({
      where: { id: currentUserId },
      select: {
        id: true,
        name: true,
        username: true,
        avatarUrl: true,
        reputation: true,
        _count: { select: { submissions: true, comments: true } }
      }
    });
    
    if (user) {
      currentUserData = user;
      const countHigher = await prisma.user.count({
        where: { reputation: { gt: user.reputation } }
      });
      currentUserRank = countHigher + 1;
    }
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Leaderboard</h1>
        <p className="text-muted-foreground mt-2">
          Os 50 membros mais dedicados na missão de revisar e compartilhar código (Atualizado a cada 5m).
        </p>
      </div>

      <div className="rounded-xl border bg-card overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-muted-foreground uppercase bg-muted/50 border-b">
              <tr>
                <th scope="col" className="px-6 py-4 font-semibold text-center w-20">Rank</th>
                <th scope="col" className="px-6 py-4 font-semibold">Usuário</th>
                <th scope="col" className="px-6 py-4 font-semibold">Rank Nível</th>
                <th scope="col" className="px-6 py-4 font-semibold text-center">Reputação</th>
                <th scope="col" className="px-6 py-4 font-semibold text-center hidden md:table-cell">Submissions</th>
                <th scope="col" className="px-6 py-4 font-semibold text-center hidden md:table-cell">Comentários</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {topUsers.map((user, idx) => {
                const rank = idx + 1;
                const isMe = user.id === currentUserId;

                return (
                  <tr 
                    key={user.id} 
                    className={cn(
                      "hover:bg-muted/30 transition-colors",
                      isMe ? "bg-primary/5 dark:bg-primary/10 border-l-4 border-l-primary" : "border-l-4 border-l-transparent"
                    )}
                  >
                    <td className="px-6 py-4 flex items-center justify-center">
                      {getRankIcon(rank)}
                    </td>
                    <td className="px-6 py-4">
                      <Link href={`/profile/${user.username}`} className="flex items-center gap-3 w-fit group">
                        <UserAvatar url={user.avatarUrl} name={user.name} />
                        <div>
                          <p className="font-semibold group-hover:underline text-base">{user.name || user.username}</p>
                          <p className="text-xs text-muted-foreground">@{user.username}</p>
                        </div>
                      </Link>
                    </td>
                    <td className="px-6 py-4">
                      <ReputationBadge reputation={user.reputation} />
                    </td>
                    <td className="px-6 py-4 text-center font-mono font-bold text-lg text-primary">
                      {user.reputation}
                    </td>
                    <td className="px-6 py-4 text-center hidden md:table-cell text-muted-foreground">
                      {user._count.submissions}
                    </td>
                    <td className="px-6 py-4 text-center hidden md:table-cell text-muted-foreground">
                      {user._count.comments}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Current User Outside Top 50 Footer */}
        {currentUserData && (
          <div className="bg-muted/40 border-t border-t-primary/20 p-4">
            <div className="flex items-center justify-between mx-2 gap-4 text-sm bg-background border px-4 py-3 rounded-lg shadow-sm">
             <div className="flex items-center gap-4">
                <span className="font-bold text-lg text-muted-foreground w-12 text-center">{currentUserRank}º</span>
                <div className="flex items-center gap-3">
                  <UserAvatar url={currentUserData.avatarUrl} name={currentUserData.name} />
                  <span className="font-semibold text-base">{currentUserData.name || currentUserData.username} (Você)</span>
                </div>
             </div>
             <div className="flex items-center gap-6">
                <ReputationBadge reputation={currentUserData.reputation} />
                <span className="font-mono font-bold text-primary mr-2">{currentUserData.reputation} pt</span>
             </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
