import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { LANGUAGES } from "@/lib/constants";

// ─── Zod Schema ───

const createProjectSchema = z.object({
  name: z.string().min(3).max(50),
  description: z.string().optional(),
  language: z.enum(LANGUAGES),
  isPrivate: z.boolean().optional(),
});

// ─── GET — Listar projetos ───

export async function GET(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const projects = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: session.user.id },
          { members: { some: { userId: session.user.id } } },
        ],
      },
      select: {
        id: true,
        name: true,
        description: true,
        language: true,
        isPrivate: true,
        updatedAt: true,
        owner: {
          select: {
            username: true,
            avatarUrl: true,
          },
        },
        _count: {
          select: {
            members: true,
            files: true,
          },
        },
      },
      orderBy: {
        updatedAt: "desc",
      },
    });

    return NextResponse.json({ data: projects });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch projects", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── POST — Criar projeto ───

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const body = await request.json();
    const parsed = createProjectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const { name, description, language, isPrivate } = parsed.data;

    const project = await prisma.project.create({
      data: {
        name,
        description,
        language,
        isPrivate: isPrivate ?? true,
        ownerId: session.user.id,
        members: {
          create: {
            userId: session.user.id,
            role: "OWNER",
          },
        },
      },
    });

    return NextResponse.json({ data: project }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to create project", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
