"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Lock, Globe, PlusCircle, Trash2, Users, FileCode, UserPlus, Loader2, Sparkles, MessageSquare, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/user-avatar";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CodeViewer } from "@/components/code-viewer";
import { CommentThread } from "@/components/comment-thread";
import { AiAnalysis } from "@/components/ai-analysis";
import { CodeEditor } from "@/components/code-editor";
import { useRealtime } from "@/hooks/use-realtime";

export function ProjectClient({ initialProject, initialFiles, currentUserId }: any) {
  const router = useRouter();
  
  // State
  const [members, setMembers] = useState(initialProject.members);
  const [files, setFiles] = useState(initialFiles);
  
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [fileHistory, setFileHistory] = useState<any[]>([]); // list of basic versions for tabs
  
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [versionData, setVersionData] = useState<any | null>(null); // full version code + comments
  
  // Dialogs
  const [inviteOpen, setInviteOpen] = useState(false);
  const [newFileOpen, setNewFileOpen] = useState(false);
  const [newVersionOpen, setNewVersionOpen] = useState(false);
  
  const [newFileCode, setNewFileCode] = useState("");
  const [newVersionCode, setNewVersionCode] = useState("");

  const folderInputRef = useRef<HTMLInputElement>(null);
  const [isUploadingFolder, setIsUploadingFolder] = useState(false);

  const isOwner = initialProject.ownerId === currentUserId;

  // -- Event Listeners via Pusher
  useRealtime({ projectId: initialProject.id }, {
    onVersionNew: (data: any) => {
      // data contains: fileId, versionId, version, note, authorId, createdAt
      fetchFiles(); // Refresh file list to get new author and count updates
      if (selectedFileId === data.fileId) {
        fetchFileHistory(data.fileId).then(() => {
          // auto select the new version if looking at the same file
          setSelectedVersionId(data.versionId);
        });
      }
    }
  });

  // -- Fetchers
  const fetchFiles = async () => {
    const res = await fetch(`/api/projects/${initialProject.id}/files`);
    if (res.ok) {
      const { data } = await res.json();
      setFiles(data);
    }
  };

  const fetchMembers = async () => {
    const res = await fetch(`/api/projects/${initialProject.id}/members`);
    if (res.ok) {
      const { data } = await res.json();
      setMembers(data);
    }
  };

  const fetchFileHistory = async (fileId: string) => {
    const res = await fetch(`/api/projects/${initialProject.id}/files/${fileId}`);
    if (res.ok) {
      const { data } = await res.json();
      setFileHistory(data.versions);
      if (data.versions.length > 0 && selectedFileId !== fileId) {
        setSelectedVersionId(data.versions[0].id); // default to newest version on first click
      }
      setSelectedFileId(fileId);
    }
  };

  const loadVersionData = async (versionId: string) => {
    if (!selectedFileId) return;
    setVersionData(null);
    const res = await fetch(`/api/projects/${initialProject.id}/files/${selectedFileId}/versions/${versionId}`);
    if (res.ok) {
      const { data } = await res.json();
      setVersionData(data);
    }
  };

  // -- Effects
  useEffect(() => {
    if (selectedVersionId && selectedFileId) {
      loadVersionData(selectedVersionId);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedVersionId]);

  // -- Members Handlers
  const handleInvite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const username = new FormData(e.currentTarget).get("username") as string;
    if (!username) return;

    try {
      const res = await fetch(`/api/projects/${initialProject.id}/members`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message);
      }
      toast.success("Membro convidado!");
      setInviteOpen(false);
      fetchMembers();
    } catch (err: any) {
      toast.error(err.message || "Erro ao convidar");
    }
  };

  const removeMember = async (userId: string) => {
    if (!confirm("Tem certeza que deseja remover este membro?")) return;
    try {
      const res = await fetch(`/api/projects/${initialProject.id}/members/${userId}`, { method: "DELETE" });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message);
      }
      toast.success("Membro removido");
      if (userId === currentUserId) router.push("/projects"); // left project
      else fetchMembers();
    } catch (err: any) {
      toast.error(err.message || "Erro ao remover");
    }
  };

  const openNewFile = () => {
    setNewFileCode("// Crie seu código aqui...");
    setNewFileOpen(true);
  };

  const handleCreateFile = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = fd.get("name") as string;
    const code = newFileCode;
    const note = fd.get("note") as string;

    try {
      const res = await fetch(`/api/projects/${initialProject.id}/files`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, note })
      });
      if (!res.ok) throw new Error((await res.json()).error?.message);
      toast.success("Arquivo criado");
      setNewFileOpen(false);
      fetchFiles();
    } catch (err: any) {
      toast.error(err.message || "Erro");
    }
  };

  const handleFolderUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;

    setIsUploadingFolder(true);
    toast.info(`Lendo arquivos locais...`);

    const validFiles = Array.from(fileList).filter((f) => {
      const path = f.webkitRelativePath.toLowerCase();
      // Ignore useless large directories
      if (path.includes("node_modules/") || path.includes(".git/") || path.includes(".next/")) return false;
      if (f.size > 500000) return false; // ignore files > 500KB
      return true;
    });

    const filesPayload: any[] = [];
    
    for (const file of validFiles) {
      try {
        const text = await file.text();
        filesPayload.push({
          name: file.webkitRelativePath,
          code: text,
        });
      } catch {
        // Just ignore unreadable files
      }
    }

    if (filesPayload.length === 0) {
      toast.error("Nenhum arquivo de código suportado na pasta.");
      setIsUploadingFolder(false);
      return;
    }

    // Limiting to 100 as per schema, avoiding 413 Payload Too Large
    const filesToSend = filesPayload.slice(0, 100);
    toast.info(`Fazendo upload de ${filesToSend.length} arquivos...`);

    try {
      const res = await fetch(`/api/projects/${initialProject.id}/files/bulk`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ files: filesToSend })
      });

      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error?.message);
      }

      toast.success("Pasta importada com sucesso!");
      fetchFiles();
    } catch (err: any) {
      toast.error(err.message || "Erro no upload da pasta");
    } finally {
      setIsUploadingFolder(false);
      if (folderInputRef.current) folderInputRef.current.value = "";
    }
  };

  const openNewVersion = () => {
    setNewVersionCode(versionData?.code || "");
    setNewVersionOpen(true);
  };

  const handleCreateVersion = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedFileId) return;
    const fd = new FormData(e.currentTarget);
    const code = newVersionCode;
    const note = fd.get("note") as string;

    try {
      const res = await fetch(`/api/projects/${initialProject.id}/files/${selectedFileId}/versions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, note })
      });
      if (!res.ok) throw new Error((await res.json()).error?.message);
      toast.success("Nova versão criada");
      setNewVersionOpen(false);
      // Wait for Pusher event, it will refresh automatically
    } catch (err: any) {
      toast.error(err.message || "Erro");
    }
  };

  // -- Comment Thread Logic (Client Side mapping)
  const [activeFormLine, setActiveFormLine] = useState<number | null>(null);
  const [commentBody, setCommentBody] = useState("");
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Group comments by lineStart
  const commentsByLine = useMemo(() => {
    const map: Record<number, any[]> = {};
    if (!versionData?.comments) return map;
    versionData.comments.forEach((c: any) => {
      const line = c.lineStart || 0;
      if (!map[line]) map[line] = [];
      map[line].push(c);
    });
    return map;
  }, [versionData?.comments]);

  const submitInlineComment = async (lineNumber: number) => {
    if (!commentBody.trim() || !versionData) return;
    setIsSubmittingComment(true);
    try {
      const payload = {
        fileVersionId: versionData.id,
        body: commentBody.trim(),
        lineStart: lineNumber,
        lineEnd: lineNumber,
      };
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      if (!res.ok) throw new Error("Falha ao comentar");
      
      // Reload version data immediately to show comment
      loadVersionData(versionData.id);
      setActiveFormLine(null);
      setCommentBody("");
      toast.success("Comentário adicionado");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsSubmittingComment(false);
    }
  };

  const submitReply = async (parentId: string, body: string, lineNumber?: number) => {
    if (!versionData) return;
    try {
      const payload = {
        fileVersionId: versionData.id,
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
      if (!res.ok) throw new Error("Erro ao responder");
      loadVersionData(versionData.id);
      toast.success("Resposta enviada");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const toggleResolveComment = async (commentId: string, resolved: boolean) => {
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isResolved: resolved })
      });
      if (!res.ok) throw new Error("Erro");
      loadVersionData(versionData!.id);
      toast.success(resolved ? "Resolvido" : "Reaberto");
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const deleteComment = async (commentId: string) => {
    try {
      await fetch(`/api/comments/${commentId}`, { method: "DELETE" });
      loadVersionData(versionData!.id);
      toast.success("Excluído");
    } catch (err) { }
  };

  const renderBelowLine = useCallback((lineNumber: number) => {
    const hasActiveForm = activeFormLine === lineNumber;
    const lineComments = commentsByLine[lineNumber] || [];

    if (!hasActiveForm && lineComments.length === 0) return null;

    return (
      <div className="bg-background border-y border-border/40 p-4 space-y-4 my-2 select-auto">
        {lineComments.length > 0 && versionData && (
          <CommentThread
            comments={lineComments}
            submissionAuthorId={versionData.authorId} // The author of the code being reviewed
            currentUserId={currentUserId}
            onResolve={toggleResolveComment}
            onDelete={deleteComment}
            onReply={(parentId, body) => submitReply(parentId, body, lineNumber)}
          />
        )}
        
        {hasActiveForm && (
          <div className="flex gap-3 bg-muted/20 p-4 rounded-md border text-foreground">
            <div className="flex-1 space-y-3">
              <Textarea
                placeholder="Insira seu comentário sobre esta linha..."
                value={commentBody}
                onChange={(e) => setCommentBody(e.target.value)}
                className="min-h-[80px]"
                autoFocus
              />
              <div className="flex gap-2">
                <Button size="sm" onClick={() => submitInlineComment(lineNumber)} disabled={isSubmittingComment}>
                  {isSubmittingComment && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Comentar
                </Button>
                <Button size="sm" variant="ghost" onClick={() => setActiveFormLine(null)} disabled={isSubmittingComment}>
                  Cancelar
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFormLine, commentsByLine, commentBody, isSubmittingComment, versionData, currentUserId]);


  return (
    <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-6rem)]">
      
      {/* LEFT COLUMN: 35% */}
      <div className="w-full lg:w-[35%] flex flex-col gap-6 overflow-y-auto pr-2 border-r border-border/40 pb-16">
        
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm text-primary font-medium uppercase tracking-widest">
            {initialProject.isPrivate ? <Lock className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
            {initialProject.isPrivate ? "Projeto Privado" : "Projeto Público"}
          </div>
          <h1 className="text-3xl font-bold tracking-tight">{initialProject.name}</h1>
          <div className="flex gap-2">
            <Badge variant="outline" className="text-foreground">{initialProject.language}</Badge>
          </div>
          {initialProject.description && (
            <p className="text-muted-foreground text-sm">{initialProject.description}</p>
          )}
        </div>

        {/* Membros */}
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="font-semibold flex items-center gap-2">
              <Users className="w-4 h-4 text-muted-foreground" /> Membros ({members.length})
            </h3>
            {isOwner && (
              <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
                <DialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="h-8 gap-1">
                    <UserPlus className="w-3.5 h-3.5" /> Convidar
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Convidar Membro</DialogTitle>
                  </DialogHeader>
                  <form onSubmit={handleInvite} className="space-y-4 pt-4">
                    <div className="space-y-2">
                      <Label>Username do usuário</Label>
                      <Input name="username" placeholder="joaodasilva" required />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <Button type="button" variant="outline" onClick={() => setInviteOpen(false)}>Cancelar</Button>
                      <Button type="submit">Convidar</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
          <div className="space-y-3">
            {members.map((m: any) => (
              <div key={m.id} className="flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <UserAvatar url={m.user.avatarUrl} name={m.user.username} className="w-8 h-8" />
                  <div className="flex flex-col">
                    <span className="text-sm font-medium">{m.user.username}</span>
                    <span className="text-xs text-muted-foreground">{m.role === "OWNER" ? "Dono" : "Revisor"}</span>
                  </div>
                </div>
                {(isOwner || m.userId === currentUserId) && m.role !== "OWNER" && (
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => removeMember(m.userId)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Arquivos */}
        <div className="space-y-4 flex-1">
          <div className="flex items-center justify-between border-b pb-2">
            <h3 className="font-semibold flex items-center gap-2">
              <FileCode className="w-4 h-4 text-muted-foreground" /> Arquivos ({files.length})
            </h3>
            <div className="flex gap-1 items-center">
              <input 
                type="file" 
                className="hidden" 
                ref={folderInputRef}
                // @ts-ignore
                webkitdirectory="" 
                directory="" 
                multiple 
                onChange={handleFolderUpload}
              />
              <Button variant="outline" size="sm" className="h-8 gap-1 bg-accent/10 border-accent/20 hover:bg-accent/20 text-accent-foreground" disabled={isUploadingFolder} onClick={() => folderInputRef.current?.click()}>
                {isUploadingFolder ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-3.5 h-3.5" />}
                <span>Upload Pasta</span>
              </Button>
              <Dialog open={newFileOpen} onOpenChange={setNewFileOpen}>
                <Button variant="ghost" size="sm" className="h-8 gap-1" onClick={openNewFile}>
                  <PlusCircle className="w-3.5 h-3.5" /> <span>Novo Arquivo</span>
                </Button>
                <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Criar Novo Arquivo</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleCreateFile} className="space-y-4 pt-4">
                  <div className="space-y-2">
                    <Label>Nome do arquivo <span className="text-muted-foreground font-normal">(inclua extensão)</span></Label>
                    <Input name="name" placeholder="ex: index.js" required />
                  </div>
                  <div className="space-y-2">
                    <Label>Código inicial</Label>
                    <div className="border rounded-md">
                      <CodeEditor className="h-[250px]" value={newFileCode} language={initialProject.language} onChange={setNewFileCode} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>Nota de versão (Opcional)</Label>
                    <Input name="note" placeholder="ex: Configuração inicial" />
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => setNewFileOpen(false)}>Cancelar</Button>
                    <Button type="submit">Salvar Arquivo</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
            </div>
          </div>
          
          <div className="space-y-2">
            {files.length === 0 ? (
              <div className="text-sm text-muted-foreground py-4 text-center">Nenhum arquivo no projeto.</div>
            ) : (
              files.map((f: any) => (
                <div 
                  key={f.id} 
                  onClick={() => fetchFileHistory(f.id)}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${selectedFileId === f.id ? 'bg-primary/10 border-primary/30' : 'hover:bg-muted bg-card'}`}
                >
                  <div className="flex justify-between items-start mb-1">
                    <span className="font-medium text-sm truncate">{f.name}</span>
                    <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                      v{(f.versions && f.versions.length > 0) ? f.versions[0].version : (f.versionCount || 1)}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center text-xs text-muted-foreground">
                    <span className="truncate max-w-[120px]">
                      {(f.versions && f.versions[0]?.author) ? `Por ${f.versions[0].author.username}` : "Atualizado"}
                    </span>
                    <span>
                      {formatDistanceToNow(new Date(f.updatedAt), { addSuffix: true, locale: ptBR })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>

      {/* RIGHT COLUMN: 65% */}
      <div className="w-full lg:w-[65%] flex flex-col overflow-hidden pb-16">
        {!selectedFileId ? (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground space-y-4">
            <FileCode className="w-16 h-16 opacity-20" />
            <p>Selecione um arquivo para visualizar</p>
          </div>
        ) : (
           <div className="flex flex-col h-full space-y-4">
             {/* Header + Tabs */}
             <div className="flex flex-col gap-4 border-b pb-4 shrink-0">
               <div className="flex items-center justify-between">
                 <h2 className="text-xl font-bold font-mono">
                   {files.find((f:any) => f.id === selectedFileId)?.name}
                 </h2>
                 <Dialog open={newVersionOpen} onOpenChange={setNewVersionOpen}>
                   <Button size="sm" className="gap-2" onClick={openNewVersion}>
                     <PlusCircle className="w-4 h-4" /> Nova versão
                   </Button>
                   <DialogContent className="max-w-3xl h-[80vh] flex flex-col">
                     <DialogHeader>
                       <DialogTitle>Criar Nova Versão</DialogTitle>
                     </DialogHeader>
                     <form onSubmit={handleCreateVersion} className="flex flex-col flex-1 gap-4 pt-4 overflow-hidden">
                       <div className="flex-1 min-h-[300px] border rounded-md">
                         <CodeEditor 
                           value={newVersionCode} 
                           language={initialProject.language} 
                           onChange={setNewVersionCode} 
                           className="h-full"
                         />
                       </div>
                       <div className="space-y-2 shrink-0">
                         <Label>O que mudou nesta versão?</Label>
                         <Input name="note" placeholder="Descritivo curto da alteração" required />
                       </div>
                       <div className="flex justify-end gap-2 pt-2 shrink-0">
                         <Button type="button" variant="outline" onClick={() => setNewVersionOpen(false)}>Cancelar</Button>
                         <Button type="submit">Salvar nova versão</Button>
                       </div>
                     </form>
                   </DialogContent>
                 </Dialog>
               </div>
               
               {fileHistory.length > 0 && (
                 <Tabs value={selectedVersionId || ""} onValueChange={(val) => setSelectedVersionId(val)} className="w-full">
                   <TabsList className="w-full justify-start overflow-x-auto h-auto p-1 rounded-md bg-muted">
                     {fileHistory.map(v => (
                       <TabsTrigger key={v.id} value={v.id} className="text-xs px-4 py-1.5 data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm">
                         v{v.version}
                       </TabsTrigger>
                     ))}
                   </TabsList>
                 </Tabs>
               )}
             </div>

             {/* Version Detail View */}
             <div className="flex-1 overflow-y-auto space-y-6 pr-2 pb-8">
               {!versionData ? (
                 <div className="flex justify-center items-center py-20">
                   <Loader2 className="w-8 h-8 text-muted-foreground animate-spin" />
                 </div>
               ) : (
                 <>
                   {/* Meta info block */}
                   <div className="flex items-center justify-between bg-muted/30 p-4 rounded-lg border text-sm">
                     <div className="space-y-1">
                       <div className="flex items-center gap-2 font-medium text-foreground">
                         <UserAvatar url={versionData.author?.avatarUrl} name={versionData.author?.username} className="w-5 h-5 !text-[10px]" />
                         {versionData.author?.username}
                       </div>
                       <div className="text-muted-foreground flex gap-2 items-center">
                         Enviado {formatDistanceToNow(new Date(versionData.createdAt), { addSuffix: true, locale: ptBR })}
                       </div>
                     </div>
                     {versionData.note && (
                       <div className="max-w-[50%] text-right">
                         <Badge variant="secondary" className="mb-1 text-xs">Nota de Versão</Badge>
                         <p className="text-muted-foreground text-sm truncate">{versionData.note}</p>
                       </div>
                     )}
                   </div>

                   {/* Code Section */}
                   <div className="border rounded-md overflow-hidden shadow-sm">
                     <CodeViewer 
                       code={versionData.code} 
                       language={initialProject.language}
                       onLineClick={(num) => setActiveFormLine(num)}
                       renderBelowLine={renderBelowLine}
                     />
                   </div>

                   {/* General Comments (Line 0) */}
                   {commentsByLine[0] && commentsByLine[0].length > 0 && (
                     <div className="space-y-4 pt-4 border-t">
                       <h3 className="text-lg font-bold flex items-center gap-2">
                         <MessageSquare className="w-5 h-5 text-muted-foreground" />
                         Comentários Gerais
                       </h3>
                       <CommentThread
                         comments={commentsByLine[0]}
                         submissionAuthorId={versionData.authorId}
                         currentUserId={currentUserId}
                         onResolve={toggleResolveComment}
                         onDelete={deleteComment}
                         onReply={(parentId, body) => submitReply(parentId, body, 0)}
                       />
                     </div>
                   )}

                   {/* AI Info */}
                   <div className="pt-4 border-t">
                     <AiAnalysis 
                       fileVersionId={versionData.id}
                       initialAnalysis={versionData.aiAnalysis}
                       isLoading={false}
                     />
                   </div>
                 </>
               )}
             </div>
           </div>
        )}
      </div>

    </div>
  );
}
