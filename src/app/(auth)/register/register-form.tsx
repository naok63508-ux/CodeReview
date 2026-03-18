"use client";

import { useFormState, useFormStatus } from "react-dom";
import { registerAction } from "../actions";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Loader2 } from "lucide-react";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full bg-accent hover:bg-accent/90 text-white" disabled={pending}>
      {pending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
      {pending ? "Criando conta..." : "Criar conta"}
    </Button>
  );
}

export function RegisterForm() {
  const [state, formAction] = useFormState(registerAction, null);

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <div className="p-3 text-sm text-destructive border border-destructive/50 bg-destructive/10 rounded-md">
          {state.error}
        </div>
      )}
      <div className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="name">Nome completo</Label>
          <Input id="name" name="name" type="text" required placeholder="Mikael Barros" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="username">Username</Label>
          <Input id="username" name="username" type="text" required placeholder="mikael" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" required placeholder="seu@email.com" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="password">Senha</Label>
          <Input id="password" name="password" type="password" required minLength={6} placeholder="Mínimo 6 caracteres" />
        </div>
      </div>
      <SubmitButton />
      <div className="text-center text-sm pt-2">
        Já tem uma conta?{" "}
        <Link href="/login" className="text-accent hover:underline">
          Fazer login
        </Link>
      </div>
    </form>
  );
}
