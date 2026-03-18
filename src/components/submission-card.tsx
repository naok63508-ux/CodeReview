import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MessageSquare, ThumbsUp } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/user-avatar";
import { ReputationBadge } from "@/components/reputation-badge";
import type { SubmissionWithAuthor } from "@/types";

type SubmissionCardProps = {
  submission: SubmissionWithAuthor;
};

// Map languages to colors for visual distinctiveness
const LANGUAGE_COLORS: Record<string, string> = {
  javascript: "bg-yellow-400 hover:bg-yellow-500 text-black",
  typescript: "bg-blue-500 hover:bg-blue-600 text-white",
  python: "bg-green-500 hover:bg-green-600 text-white",
  rust: "bg-orange-500 hover:bg-orange-600 text-white",
  go: "bg-cyan-500 hover:bg-cyan-600 text-black",
};

export function SubmissionCard({ submission }: SubmissionCardProps) {
  const timeAgo = formatDistanceToNow(new Date(submission.createdAt), {
    addSuffix: true,
    locale: ptBR,
  });

  const langColor = LANGUAGE_COLORS[submission.language] || "bg-gray-500 text-white";

  return (
    <Link href={`/review/${submission.id}`} className="block transition-all hover:-translate-y-1">
      <Card className="h-full hover:border-primary/50 transition-colors cursor-pointer">
        <CardHeader className="flex flex-row items-center gap-3 pb-2">
          <UserAvatar
            url={submission.author.avatarUrl}
            name={submission.author.name}
            username={submission.author.username}
          />
          <div className="flex flex-col flex-grow">
            <span className="text-sm font-semibold">{submission.author.name || submission.author.username}</span>
            <span className="text-xs text-muted-foreground">{timeAgo}</span>
          </div>
          <ReputationBadge reputation={submission.author.reputation} />
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <h3 className="text-lg font-bold line-clamp-2 mb-1">{submission.title}</h3>
            {submission.description && (
              <p className="text-sm text-muted-foreground line-clamp-2">{submission.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge className={langColor}>{submission.language}</Badge>
            {submission.tags.map((tag) => (
              <Badge key={tag.id} variant="secondary">
                {tag.name}
              </Badge>
            ))}
          </div>

          <div className="flex items-center justify-between pt-2 border-t text-sm text-muted-foreground">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1">
                <MessageSquare className="w-4 h-4" />
                {submission._count?.comments || 0}
              </span>
              <span className="flex items-center gap-1">
                <ThumbsUp className="w-4 h-4" />
                {submission._count?.reactions || 0}
              </span>
            </div>
            {submission.status === "RESOLVED" && (
              <Badge variant="outline" className="border-green-500 text-green-600 bg-green-50 dark:bg-green-950/20">
                Resolvido
              </Badge>
            )}
            {submission.status === "IN_REVIEW" && (
              <Badge variant="outline" className="border-blue-500 text-blue-600 bg-blue-50 dark:bg-blue-950/20">
                Em Revisão
              </Badge>
            )}
            {submission.status === "OPEN" && (
              <Badge variant="outline" className="border-orange-500 text-orange-600 bg-orange-50 dark:bg-orange-950/20">
                Aberto
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
