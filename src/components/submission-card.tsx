import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MessageSquare, ThumbsUp } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/user-avatar";
import { ReputationBadge } from "@/components/reputation-badge";
import { cn } from "@/lib/utils";
import type { SubmissionWithAuthor } from "@/types";

type SubmissionCardProps = {
  submission: SubmissionWithAuthor;
};

const LANGUAGE_COLORS: Record<string, string> = {
  javascript: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 border-yellow-500/20",
  typescript: "bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20",
  python: "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20",
  rust: "bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20",
  go: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border-cyan-500/20",
};

export function SubmissionCard({ submission }: SubmissionCardProps) {
  const timeAgo = formatDistanceToNow(new Date(submission.createdAt), {
    addSuffix: true,
    locale: ptBR,
  });

  const langColor = LANGUAGE_COLORS[submission.language.toLowerCase()] || "bg-muted text-muted-foreground border-border";

  return (
    <Link href={`/review/${submission.id}`} className="block group">
      <div className={cn(
        "h-full rounded-lg border bg-card p-5",
        "transition-colors duration-200",
        "hover:border-accent/40"
      )}>
        {/* Header */}
        <div className="flex items-center gap-3 mb-3">
          <UserAvatar
            url={submission.author.avatarUrl}
            name={submission.author.name}
            username={submission.author.username}
          />
          <div className="flex flex-col flex-grow min-w-0">
            <span className="text-sm font-medium truncate">{submission.author.name || submission.author.username}</span>
            <span className="text-xs text-muted-foreground">{timeAgo}</span>
          </div>
          <ReputationBadge reputation={submission.author.reputation} />
        </div>

        {/* Content */}
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold line-clamp-2 mb-1">{submission.title}</h3>
            {submission.description && (
              <p className="text-xs text-muted-foreground line-clamp-2">{submission.description}</p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="outline" className={cn("text-[11px] border", langColor)}>
              {submission.language}
            </Badge>
            {submission.tags.map((tag) => (
              <Badge key={tag.id} variant="secondary" className="text-[11px]">
                {tag.name}
              </Badge>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-3 mt-3 border-t text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5" />
              {submission._count?.comments || 0}
            </span>
            <span className="flex items-center gap-1">
              <ThumbsUp className="w-3.5 h-3.5" />
              {submission._count?.reactions || 0}
            </span>
          </div>
          {submission.status === "RESOLVED" && (
            <Badge variant="outline" className="text-[10px] border-green-500/30 text-green-600 dark:text-green-400">Resolvido</Badge>
          )}
          {submission.status === "IN_REVIEW" && (
            <Badge variant="outline" className="text-[10px] border-blue-500/30 text-blue-600 dark:text-blue-400">Em Revisão</Badge>
          )}
          {submission.status === "OPEN" && (
            <Badge variant="outline" className="text-[10px] border-accent/30 text-accent">Aberto</Badge>
          )}
        </div>
      </div>
    </Link>
  );
}
