import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import Link from "next/link";
import { Folder, Users, FileCode, Lock, Globe } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { UserAvatar } from "@/components/user-avatar";
import { CreateProjectDialog } from "@/components/projects/create-project-dialog";

export default async function ProjectsPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const headersList = headers();
  const host = headersList.get("host");
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const baseUrl = `${protocol}://${host}`;

  const res = await fetch(`${baseUrl}/api/projects`, {
    headers: {
      cookie: headersList.get("cookie") || "",
    },
    cache: "no-store" 
  });

  const body = await res.json();
  const projects = body.data || [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projetos</h1>
          <p className="text-muted-foreground">Gerencie seus projetos e convide colegas para colaborar.</p>
        </div>
        <CreateProjectDialog />
      </div>

      {!projects || projects.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center p-12 text-center space-y-4">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Folder className="w-8 h-8 text-primary" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-semibold">Você ainda não tem projetos.</h3>
              <p className="text-muted-foreground max-w-sm mx-auto">
                Crie o primeiro para começar a versionar arquivos e revisar código com sua equipe!
              </p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {projects.map((project: any) => (
            <Link key={project.id} href={`/projects/${project.id}`}>
              <Card className="h-full hover:border-primary/50 transition-colors group cursor-pointer flex flex-col">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <CardTitle className="group-hover:text-primary transition-colors flex items-center gap-2">
                      {project.name}
                      {project.isPrivate ? (
                        <span title="Privado"><Lock className="w-4 h-4 text-muted-foreground" /></span>
                      ) : (
                        <span title="Público"><Globe className="w-4 h-4 text-muted-foreground" /></span>
                      )}
                    </CardTitle>
                    <Badge variant="outline">{project.language}</Badge>
                  </div>
                  {project.description && (
                    <CardDescription className="line-clamp-2 mt-2">{project.description}</CardDescription>
                  )}
                </CardHeader>
                <CardContent className="mt-auto pt-4 border-t w-full">
                  <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-1.5" title="Owner">
                        <UserAvatar url={project.owner.avatarUrl} name={project.owner.username} className="w-5 h-5 !text-[10px]" />
                        <span className="truncate max-w-[80px] font-medium">{project.owner.username}</span>
                      </div>
                      <div className="flex items-center gap-1.5" title="Membros">
                        <Users className="w-4 h-4" />
                        <span>{project._count?.members || 0}</span>
                      </div>
                      <div className="flex items-center gap-1.5" title="Arquivos">
                        <FileCode className="w-4 h-4" />
                        <span>{project._count?.files || 0}</span>
                      </div>
                    </div>
                    <span>
                      {formatDistanceToNow(new Date(project.updatedAt), { addSuffix: true, locale: ptBR })}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
