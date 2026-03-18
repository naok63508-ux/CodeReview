import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ─── GET — Obter detalhes de um arquivo e seu histórico de versões ───

export async function GET(request: NextRequest, { params }: { params: { id: string; fileId: string } }) {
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

    const file = await prisma.projectFile.findUnique({
      where: { id: params.fileId },
      include: {
        versions: {
          select: {
            id: true,
            version: true,
            note: true,
            authorId: true,
            createdAt: true,
            author: { select: { username: true } },
          },
          orderBy: { version: "desc" },
        },
      },
    });

    if (!file) {
      return NextResponse.json(
        { error: { message: "File not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    if (file.projectId !== params.id) {
      return NextResponse.json(
        { error: { message: "File does not belong to this project", code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    return NextResponse.json({ data: file });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch file", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── DELETE — Excluir arquivo do projeto ───

export async function DELETE(request: NextRequest, { params }: { params: { id: string; fileId: string } }) {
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
      select: { ownerId: true },
    });

    if (!project) {
      return NextResponse.json(
        { error: { message: "Project not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    if (project.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: { message: "Only the project owner can delete files", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const file = await prisma.projectFile.findUnique({
      where: { id: params.fileId },
      select: { projectId: true },
    });

    if (!file) {
      return NextResponse.json(
        { error: { message: "File not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    if (file.projectId !== params.id) {
      return NextResponse.json(
        { error: { message: "File does not belong to this project", code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    await prisma.projectFile.delete({
      where: { id: params.fileId },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to delete file", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
