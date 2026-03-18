import { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GithubLoginButton } from "./github-button"; // Client component wrapper

export const metadata: Metadata = {
  title: "Login",
  description: "Acesse o Codeflow com o GitHub",
};

export default async function LoginPage() {
  const session = await auth();

  if (session?.user) {
    redirect("/");
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center space-y-2">
          <CardTitle className="text-2xl font-bold font-mono">Codeflow</CardTitle>
          <CardDescription>Code review colaborativo com IA</CardDescription>
        </CardHeader>
        <CardContent className="flex justify-center pt-2">
          <GithubLoginButton />
        </CardContent>
      </Card>
    </div>
  );
}
