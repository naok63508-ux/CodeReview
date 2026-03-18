import { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Cadastre-se — Codeflow",
  description: "Crie sua conta no Codeflow",
};

export default async function RegisterPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-sm space-y-8 animate-fade-in my-8">
        <div className="text-center space-y-2">
          <h1 className="font-mono font-bold text-3xl tracking-tight">
            Code<span className="text-accent">flow</span>
          </h1>
          <p className="text-sm text-muted-foreground">
            Crie sua conta para começar
          </p>
        </div>

        <div className="border rounded-lg bg-card p-6 shadow-sm">
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}
