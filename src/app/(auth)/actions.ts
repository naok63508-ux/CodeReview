"use server";

import { signIn } from "@/lib/auth";
import { AuthError } from "next-auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";

export async function loginAction(prevState: any, formData: FormData) {
  try {
    const email = formData.get("email") as string;
    const password = formData.get("password") as string;

    if (!email || !password) {
      return { error: "Email e senha são obrigatórios." };
    }

    await signIn("credentials", {
      email,
      password,
      redirect: false, // Handle redirect manually to catch errors
    });

  } catch (error) {
    if (error instanceof AuthError) {
      switch (error.type) {
        case "CredentialsSignin":
          return { error: "Credenciais inválidas." };
        default:
          return { error: "Ocorreu um erro no login." };
      }
    }
    // se não for AuthError, e for redirect error, joga pra cima
    if ((error as any).message?.includes("NEXT_REDIRECT")) {
      throw error;
    }
    return { error: "Erro desconhecido." };
  }
  
  redirect("/");
}

export async function registerAction(prevState: any, formData: FormData) {
  const name = formData.get("name") as string;
  const username = formData.get("username") as string;
  const email = formData.get("email") as string;
  const password = formData.get("password") as string;

  if (!name || !username || !email || !password) {
    return { error: "Preencha todos os campos." };
  }

  // Verificar se email ou username já existem
  const existingUser = await prisma.user.findFirst({
    where: {
      OR: [{ email }, { username }],
    },
  });

  if (existingUser) {
    if (existingUser.email === email) return { error: "E-mail já está em uso." };
    if (existingUser.username === username) return { error: "Nome de usuário já está em uso." };
  }

  // Criptografar a senha
  const hashedPassword = await bcrypt.hash(password, 10);

  // Criar o usuário
  try {
    const user = await prisma.user.create({
      data: {
        name,
        username,
        email,
        password: hashedPassword,
        // Mock de githubId para não quebrar o banco se ficasse required em algum lugar, mas agora é opcional.
      },
    });

    // Se criou, fazer login automático
  } catch (e) {
    console.error(e);
    return { error: "Erro ao criar usuário no banco de dados." };
  }

  await signIn("credentials", {
    email,
    password,
    redirect: false,
  });

  redirect("/");
}
