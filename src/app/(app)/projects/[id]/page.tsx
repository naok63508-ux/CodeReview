import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { ProjectClient } from "./project-client";

export default async function ProjectDetailsPage({ params }: { params: { id: string } }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const headersList = headers();
  const host = headersList.get("host");
  const protocol = process.env.NODE_ENV === "development" ? "http" : "https";
  const baseUrl = `${protocol}://${host}`;

  // Fetch Project Details
  const res = await fetch(`${baseUrl}/api/projects/${params.id}`, {
    headers: { cookie: headersList.get("cookie") || "" },
    cache: "no-store" 
  });
  
  if (!res.ok) {
    if (res.status === 404) return <div className="p-8 text-center text-muted-foreground">Projeto não encontrado</div>;
    return <div className="p-8 text-center text-destructive">Acesso negado ou erro ao carregar projeto</div>;
  }

  const { data: project } = await res.json();

  // Fetch Detailed Files (with latest version author)
  const filesRes = await fetch(`${baseUrl}/api/projects/${params.id}/files`, {
    headers: { cookie: headersList.get("cookie") || "" },
    cache: "no-store" 
  });
  
  const filesBody = filesRes.ok ? await filesRes.json() : { data: [] };
  const files = filesBody.data || [];

  return (
    <ProjectClient 
      initialProject={project} 
      initialFiles={files} 
      currentUserId={session.user.id} 
    />
  );
}
