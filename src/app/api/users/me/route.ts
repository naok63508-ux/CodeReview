import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

const updateSchema = z.object({
  bio: z.string().max(300, "Bio pode ter no máximo 300 caracteres.").nullable(),
});

export async function PATCH(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: { message: "Não autorizado", code: "UNAUTHORIZED" } }, { status: 401 });
    }

    const body = await req.json();
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } }, { status: 400 });
    }

    const user = await prisma.user.update({
      where: { id: session.user.id },
      data: { bio: parsed.data.bio },
      select: { id: true, bio: true, username: true }
    });

    return NextResponse.json({ data: user });
  } catch (err: any) {
    console.error(err);
    return NextResponse.json({ error: { message: "Erro interno", code: "INTERNAL_SERVER_ERROR" } }, { status: 500 });
  }
}
