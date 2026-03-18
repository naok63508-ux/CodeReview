import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { AppNavigation } from "@/components/app-navigation";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-background text-foreground">
      <AppNavigation user={session.user as any} />
      
      <main className="flex-1 w-full pb-16 md:pb-0 overflow-y-auto">
        <div className="max-w-6xl mx-auto p-4 md:p-8 animate-fade-in">
          {children}
        </div>
      </main>
    </div>
  );
}
