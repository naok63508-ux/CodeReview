import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ─── Constants & Schema ───

const EXTENSIONS = [".js", ".ts", ".py", ".go", ".rs", ".java", ".cs", ".cpp", ".php", ".rb", ".swift", ".kt"];

const createFileSchema = z.object({
  name: z.string().min(1).max(100).refine((name) => EXTENSIONS.some((ext) => name.endsWith(ext)), {
    message: "File name must end with a supported extension: " + EXTENSIONS.join(", "),
  }),
  code: z.string().min(10).max(10000),
  note: z.string().optional(),
});

// ─── GET — Listar arquivos do projeto ───

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: params.id },
      select: { ownerId: true, members: { select: { userId: true } } },
    });

    if (!project) {
      return NextResponse.json(
        { error: { message: "Project not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    const isMember = project.ownerId === session.user.id || project.members.some((m) => m.userId === session.user?.id);
    if (!isMember) {
      return NextResponse.json(
        { error: { message: "Access denied. Only members can view files.", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const files = await prisma.projectFile.findMany({
      where: { projectId: params.id },
      include: {
        versions: {
          orderBy: { version: "desc" },
          take: 1,
          include: {
            author: { select: { username: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const data = files.map((f) => ({
      id: f.id,
      name: f.name,
      projectId: f.projectId,
      createdAt: f.createdAt,
      updatedAt: f.versions[0]?.createdAt ?? f.updatedAt,
      latestVersion: f.versions[0]
        ? {
            id: f.versions[0].id,
            version: f.versions[0].version,
            code: f.versions[0].code,
            note: f.versions[0].note,
            createdAt: f.versions[0].createdAt,
            author: f.versions[0].author,
          }
        : null,
    }));

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch files", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── POST — Criar arquivo no projeto ───

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: params.id },
      select: { ownerId: true, members: { select: { userId: true } } },
    });

    if (!project) {
      return NextResponse.json(
        { error: { message: "Project not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    const isMember = project.ownerId === session.user.id || project.members.some((m) => m.userId === session.user?.id);
    if (!isMember) {
      return NextResponse.json(
        { error: { message: "Access denied. Only members can create files.", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createFileSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const { name, code, note } = parsed.data;

    const file = await prisma.projectFile.create({
      data: {
        name,
        projectId: params.id,
        versions: {
          create: {
            code,
            note: note ?? null,
            authorId: session.user.id,
            version: 1,
          },
        },
      },
      include: {
        versions: true,
      },
    });

    return NextResponse.json({ data: file }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to create file", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
