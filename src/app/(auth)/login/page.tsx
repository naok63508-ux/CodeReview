import { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { LoginForm } from "./login-form";

export const metadata: Metadata = {
  title: "Login — Codeflow",
  description: "Acesse o Codeflow",
};

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-8 animate-fade-in">
        <div className="text-center space-y-2">
          <h1 className="font-mono font-bold text-3xl tracking-tight">
            Code<span className="text-accent">flow</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Acesse sua conta
          </p>
        </div>

        <div className="border rounded-lg bg-card p-6 shadow-sm">
          <LoginForm />
        </div>
      </div>
    </div>
  );
}
