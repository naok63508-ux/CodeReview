"use client";

import { signIn } from "next-auth/react";
import { Button } from "@/components/ui/button";
import { Github } from "lucide-react";

export function GithubLoginButton() {
  return (
    <Button className="w-full font-semibold" onClick={() => signIn("github")}>
      <Github className="w-4 h-4 mr-2" />
      Entrar com GitHub
    </Button>
  );
}
