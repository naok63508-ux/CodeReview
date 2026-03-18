"use client";

import { useState, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { MoreVertical, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CodeViewer } from "@/components/code-viewer";
import { CommentThread } from "@/components/comment-thread";
import { AiAnalysis } from "@/components/ai-analysis";
import { ReactionBar } from "@/components/reaction-bar";
import { UserAvatar } from "@/components/user-avatar";
import { useRealtime } from "@/hooks/use-realtime";
import type { SubmissionWithAuthor, CommentWithAuthor } from "@/types";
import { cn } from "@/lib/utils";

// Map languages to colors (as done in SubmissionCard)
const LANGUAGE_COLORS: Record<string, string> = {
  javascript: "bg-yellow-400 hover:bg-yellow-500 text-black",
  typescript: "bg-blue-500 hover:bg-blue-600 text-white",
  python: "bg-green-500 hover:bg-green-600 text-white",
  rust: "bg-orange-500 hover:bg-orange-600 text-white",
  go: "bg-cyan-500 hover:bg-cyan-600 text-black",
};

export function ReviewClient({ submission: initialSubmission, currentUserId }: { submission: any, currentUserId: string }) {
  const router = useRouter();

  // Submission Status tracking (for Dropdown actions)
  const [submissionStatus, setSubmissionStatus] = useState(initialSubmission.status);

  // Group comments by line (0 means general comment, but the requirement focuses on line-by-line)
  const [commentsByLine, setCommentsByLine] = useState<Record<number, CommentWithAuthor[]>>(() => {
    const map: Record<number, CommentWithAuthor[]> = {};
    initialSubmission.comments.forEach((c: CommentWithAuthor) => {
      const line = c.lineStart || 0; 
      if (!map[line]) map[line] = [];
      map[line].push(c);
    });
    return map;
  });

  const [activeFormLine, setActiveFormLine] = useState<number | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pusher handlers
  const handleCommentNew = useCallback((data: CommentWithAuthor) => {
    setCommentsByLine((prev) => {
      const line = data.lineStart || 0;
      
      // We do a naive append to the root if it's new. 
      // In a production scenario with deep nested updates we'd recursively attach.
      // But Since max nesting is 1 level, we can do a quick check:
      if (data.parentId) {
        const list = prev[line] || [];
        const newList = list.map(c => {
          if (c.id === data.parentId) {
            return { ...c, replies: [...(c.replies || []), data] };
          }
          return c;
        });
        return { ...prev, [line]: newList };
      }

      const list = prev[line] || [];
      if (list.find(c => c.id === data.id)) return prev; // Avoid dup
      return { ...prev, [line]: [...list, data] };
    });
  }, []);

  const handleCommentResolved = useCallback((data: any) => {
    setCommentsByLine((prev) => {
      const line = data.lineStart || 0;
      const list = prev[line] || [];
      const newList = list.map(c => c.id === data.id ? { ...c, isResolved: data.isResolved } : c);
      return { ...prev, [line]: newList };
    });
  }, []);

  const handleCommentDeleted = useCallback((data: any) => {
    setCommentsByLine((prev) => {
      const newMap = { ...prev };
      for (const line of Object.keys(newMap)) {
        const lineNum = Number(line);
        // Remove from top level or deep
        newMap[lineNum] = newMap[lineNum]
          .filter(c => c.id !== data.id)
          .map(c => ({
            ...c,
            replies: c.replies?.filter(r => r.id !== data.id)
          }));
      }
      return newMap;
    });
  }, []);

  useRealtime({ submissionId: initialSubmission.id }, {
    onCommentNew: handleCommentNew,
    onCommentResolved: handleCommentResolved,
    onCommentDeleted: handleCommentDeleted,
  });

  // Action: Add new top-level comment inline
  const submitInlineComment = async (lineNumber: number) => {
    if (!commentBody.trim()) return;
    setIsSubmitting(true);
    try {
      const payload = {
        submissionId: initialSubmission.id,
        body: commentBody.trim(),
        lineStart: lineNumber,
        lineEnd: lineNumber,
      };

      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      
      if (!res.ok) throw new Error(json.error?.message || "Failed to comment");

      // Optimistic locally (Pusher will also fire, handleCommentNew avoids dup)
      handleCommentNew(json.data);
      
      setActiveFormLine(null);
      setCommentBody("");
      toast.success("Comentário adicionado");
    } catch (err: any) {
      toast.error(err.message || "Erro de conexão");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Action: Reply to an existing comment (invoked inside CommentThread)
  const submitReply = async (parentId: string, body: string, lineNumber?: number) => {
    try {
      const payload = {
        submissionId: initialSubmission.id,
        body,
        parentId,
        lineStart: lineNumber,
        lineEnd: lineNumber,
      };
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error?.message);
      handleCommentNew(json.data);
      toast.success("Resposta enviada");
    } catch (err: any) {
      toast.error(err.message || "Erro ao responder");
    }
  };

  // Action: Resolve comment
  const toggleResolveComment = async (commentId: string, resolved: boolean) => {
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isResolved: resolved })
      });
      if (!res.ok) throw new Error("Não foi possível atualizar o status");
      // state updated via pusher natively
      toast.success(resolved ? "Comentário resolvido" : "Comentário reaberto");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Action: Delete comment
  const deleteComment = async (commentId: string) => {
    try {
      const res = await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Não foi possível excluir o comentário");
      toast.success("Comentário excluído");
      handleCommentDeleted({ id: commentId });
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  // Submission Management
  const markSubmissionResolved = async () => {
    try {
      await fetch(`/api/submissions/${initialSubmission.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "RESOLVED" })
      });
      setSubmissionStatus("RESOLVED");
      toast.success("Submission marcada como resolvida!");
    } catch (error) {
       toast.error("Erro ao atualizar submission");
    }
  };

  const deleteSubmission = async () => {
    const confirmation = confirm("Tem certeza que deseja excluir esta submission?");
    if (!confirmation) return;
    try {
      await fetch(`/api/submissions/${initialSubmission.id}`, { method: "DELETE" });
      toast.success("Submission excluída");
      router.push("/");
    } catch (error) {
       toast.error("Erro ao excluir submission");
    }
  };

  // Computed visual properties
  const isAuthor = initialSubmission.authorId === currentUserId;
  const timeAgo = formatDistanceToNow(new Date(initialSubmission.createdAt), { addSuffix: true, locale: ptBR });
  const langColor = LANGUAGE_COLORS[initialSubmission.language.toLowerCase()] || "bg-gray-500 text-white";

  // Total comments (counting replies + parents)
  const totalCommentsCount = useMemo(() => {
    let count = 0;
    Object.values(commentsByLine).forEach(list => {
      list.forEach(c => {
        count += 1;
        if (c.replies) count += c.replies.length;
      });
    });
    return count;
  }, [commentsByLine]);

  // CodeViewer render extension
  const renderBelowLine = useCallback((lineNumber: number) => {
    const hasActiveForm = activeFormLine === lineNumber;
    const lineComments = commentsByLine[lineNumber] || [];

    if (!hasActiveForm && lineComments.length === 0) return null;

    return (
      <div className="bg-background border-y border-border/40 p-4 space-y-4 my-2 select-auto">
        {lineComments.length > 0 && (
          <CommentThread
            comments={lineComments}
            submissionAuthorId={initialSubmission.authorId}
            currentUserId={currentUserId}
            onResolve={toggleResolveComment}
            onDelete={deleteComment}
            onReply={(parentId, body) => submitReply(parentId, body, lineNumber)}
          />
        )}
        
        {hasActiveForm && (
          <div className="flex gap-3 bg-muted/20 p-4 rounded-md border">
            <div className="flex-1 space-y-3">
              <Textarea
                placeholder="Insira seu comentário sobre esta linha..."
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                className="min-h-[80px]"
                autoFocus
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => submitInlineComment(lineNumber)} disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Comentar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setActiveFormLine(null)} disabled={isSubmitting}>
                  Cancelar
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFormLine, commentsByLine, commentBody, isSubmitting, initialSubmission.authorId, currentUserId]);

  return (
    <div className="flex flex-col lg:flex-row gap-8">
      {/* 60% Left Column */}
      <div className="w-full lg:w-3/5 xl:w-[65%] space-y-6">
        {/* Header Block */}
        <div className="flex items-start justify-between">
          <div className="space-y-4">
            <h1 className="text-3xl font-bold tracking-tight">{initialSubmission.title}</h1>
            
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <Link href={`/profile/${initialSubmission.author.username}`} className="flex items-center gap-2 hover:underline">
                <UserAvatar url={initialSubmission.author.avatarUrl} name={initialSubmission.author.name} />
                <span className="font-semibold">{initialSubmission.author.name || initialSubmission.author.username}</span>
              </Link>
              
              <span className="text-muted-foreground">{timeAgo}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Badge className={langColor}>{initialSubmission.language}</Badge>
              
              {submissionStatus === "RESOLVED" && <Badge className="bg-green-500 hover:bg-green-600">Resolvido</Badge>}
              {submissionStatus === "IN_REVIEW" && <Badge className="bg-yellow-500 hover:bg-yellow-600 text-black">Em Revisão</Badge>}
              {submissionStatus === "OPEN" && <Badge className="bg-blue-500 hover:bg-blue-600 text-white">Aberto</Badge>}
              {submissionStatus === "CLOSED" && <Badge className="bg-gray-500 hover:bg-gray-600">Fechado</Badge>}

              {initialSubmission.tags.map((tag: any) => (
                <Badge key={tag.id} variant="secondary">{tag.name}</Badge>
              ))}
            </div>
            
            {initialSubmission.description && (
              <p className="text-muted-foreground mt-2">{initialSubmission.description}</p>
            )}
          </div>

          {/* Author Actions */}
          {isAuthor && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon">
                  <MoreVertical className="w-5 h-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {submissionStatus !== "RESOLVED" && (
                  <DropdownMenuItem onClick={markSubmissionResolved}>Marcar como resolvida</DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={deleteSubmission} className="text-destructive">Deletar</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>

        {/* The Code Viewer Map */}
        <div className="pt-4 border-t">
          <CodeViewer 
            code={initialSubmission.code}
            language={initialSubmission.language.toLowerCase()}
            onLineClick={(line) => setActiveFormLine(line)}
            renderBelowLine={renderBelowLine}
          />
        </div>
        
        {/* Render General Comments Here if line === 0 */}
        {commentsByLine[0] && commentsByLine[0].length > 0 && (
          <div className="mt-8 space-y-4">
            <h3 className="text-lg font-bold border-b pb-2">Comentários Gerais</h3>
            <CommentThread
              comments={commentsByLine[0]}
              submissionAuthorId={initialSubmission.authorId}
              currentUserId={currentUserId}
              onResolve={toggleResolveComment}
              onDelete={deleteComment}
              onReply={(parentId, body) => submitReply(parentId, body, 0)}
            />
          </div>
        )}
      </div>

      {/* 40% Right Column */}
      <div className="w-full lg:w-2/5 xl:w-[35%] space-y-6">
        {/* Reaction Bar Card */}
        <Card className="shadow-sm">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium uppercase tracking-wider text-muted-foreground">Reações</CardTitle>
          </CardHeader>
          <CardContent>
            <ReactionBar reactions={initialSubmission.reactionCounts} submissionId={initialSubmission.id} />
          </CardContent>
        </Card>

        {/* AI Panel */}
        <AiAnalysis 
          submissionId={initialSubmission.id} 
          initialAnalysis={initialSubmission.aiAnalysis} 
          isLoading={!initialSubmission.aiAnalysis} // Force initial loading spinner if absent
        />

        {/* Metadata Summary */}
        <Card className="shadow-sm">
          <CardContent className="p-6 space-y-4 text-sm">
            <h3 className="font-semibold flex items-center gap-2 border-b pb-2">
              Sobre esta Submission
            </h3>
            <div className="flex justify-between items-center text-muted-foreground">
              <span>Criado em</span>
              <span className="font-medium text-foreground">{new Date(initialSubmission.createdAt).toLocaleDateString("pt-BR")}</span>
            </div>
            <div className="flex justify-between items-center text-muted-foreground">
              <span>Total Comentários</span>
              <span className="font-medium text-foreground">{totalCommentsCount}</span>
            </div>
            <div className="flex justify-between items-center text-muted-foreground">
              <span>Linhas de Código</span>
              <span className="font-medium text-foreground">{initialSubmission.code.split('\n').length}</span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
