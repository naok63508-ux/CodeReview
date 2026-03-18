"use client";

import { useState } from "react";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MessageSquare, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";
import { ReactionBar } from "@/components/reaction-bar";
import type { CommentWithAuthor, ReactionCount } from "@/types";
import { cn } from "@/lib/utils";

type CommentThreadProps = {
  comments: CommentWithAuthor[];
  lineNumber?: number;
  submissionAuthorId: string;
  currentUserId: string;
  onResolve?: (commentId: string, resolved: boolean) => void;
  onReply?: (parentId: string, body: string) => void;
  onDelete?: (commentId: string) => void;
};

export function CommentThread({
  comments,
  lineNumber,
  submissionAuthorId,
  currentUserId,
  onResolve,
  onReply,
  onDelete,
}: CommentThreadProps) {
  return (
    <div className="space-y-4">
      {lineNumber !== undefined && (
        <div className="text-xs font-mono text-muted-foreground border-b pb-1 mb-2">
          Linha {lineNumber}
        </div>
      )}
      {comments.map((comment) => (
        <CommentItem
          key={comment.id}
          comment={comment}
          submissionAuthorId={submissionAuthorId}
          currentUserId={currentUserId}
          onResolve={onResolve}
          onReply={onReply}
          onDelete={onDelete}
        />
      ))}
    </div>
  );
}

function CommentItem({
  comment,
  submissionAuthorId,
  currentUserId,
  onResolve,
  onReply,
  onDelete,
}: Omit<CommentThreadProps, "comments" | "lineNumber"> & { comment: CommentWithAuthor }) {
  const [isReplying, setIsReplying] = useState(false);
  const [replyBody, setReplyBody] = useState("");
  const [showReplies, setShowReplies] = useState(true);

  const isCommentAuthor = comment.authorId === currentUserId;
  const isSubmissionAuthor = submissionAuthorId === currentUserId;
  const canDelete = isCommentAuthor || isSubmissionAuthor;
  const canResolve = isSubmissionAuthor;

  const handleReplySubmit = () => {
    if (!replyBody.trim()) return;
    onReply?.(comment.id, replyBody.trim());
    setReplyBody("");
    setIsReplying(false);
    setShowReplies(true);
  };

  const groupedReactions: ReactionCount[] = ["THUMBS_UP", "THUMBS_DOWN", "HEART", "FIRE", "EYES"].map((type) => {
    const matching = (comment.reactions || []).filter((r) => r.type === type);
    return {
      type: type as any,
      count: matching.length,
      hasReacted: matching.some((r) => r.userId === currentUserId),
    };
  });

  return (
    <div className={cn("flex gap-3", comment.isResolved && "opacity-50 transition-opacity")}>
      <UserAvatar url={comment.author.avatarUrl} name={comment.author.name} username={comment.author.username} />
      
      <div className="flex-1 space-y-2">
        <div className={cn("p-3 rounded-lg border", comment.isResolved ? "bg-muted/20" : "bg-muted/40 border-border/50")}>
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold">{comment.author.name || comment.author.username}</span>
              <span className="text-xs text-muted-foreground">
                {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true, locale: ptBR })}
              </span>
            </div>
            
            <div className="flex items-center gap-1">
              {(canResolve || canDelete) && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="h-6 w-6">
                      <MoreHorizontal className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {canResolve && (
                      <DropdownMenuItem onClick={() => onResolve?.(comment.id, !comment.isResolved)}>
                        {comment.isResolved ? "Reabrir" : "Resolver"}
                      </DropdownMenuItem>
                    )}
                    {canDelete && (
                      <DropdownMenuItem className="text-destructive" onClick={() => onDelete?.(comment.id)}>
                        Excluir
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </div>
          <p className="text-sm whitespace-pre-wrap">{comment.body}</p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <ReactionBar reactions={groupedReactions} commentId={comment.id} />
          
          <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setIsReplying(!isReplying)}>
            Responder
          </Button>
          
          {(comment.replies?.length ?? 0) > 0 && (
            <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setShowReplies(!showReplies)}>
              <MessageSquare className="w-3 h-3 mr-1" />
              {showReplies ? "Ocultar respostas" : `${comment.replies?.length} respostas`}
            </Button>
          )}
        </div>

        {isReplying && (
          <div className="flex flex-col gap-2 mt-2">
            <Textarea
              className="min-h-[60px] text-sm"
              placeholder="Sua resposta..."
              value={replyBody}
              onChange={(e) => setReplyBody(e.target.value)}
            />
            <div className="flex gap-2">
              <Button size="sm" onClick={handleReplySubmit}>Enviar</Button>
              <Button size="sm" variant="ghost" onClick={() => setIsReplying(false)}>Cancelar</Button>
            </div>
          </div>
        )}

        {showReplies && comment.replies && comment.replies.length > 0 && (
          <div className="pl-6 border-l-2 mt-4 space-y-4">
            {comment.replies.map((reply) => (
              <CommentItem
                key={reply.id}
                comment={reply}
                submissionAuthorId={submissionAuthorId}
                currentUserId={currentUserId}
                onResolve={onResolve}
                onDelete={onDelete}
                // don't pass onReply to avoid deep nesting past 1 level
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
