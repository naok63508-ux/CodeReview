import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ─── Zod Schema ───

const updateProjectSchema = z.object({
  name: z.string().min(3).max(50).optional(),
  description: z.string().optional(),
  isPrivate: z.boolean().optional(),
});

// ─── GET — Projeto único completo ───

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
      include: {
        owner: {
          select: { username: true, avatarUrl: true },
        },
        members: {
          include: {
            user: { select: { username: true, avatarUrl: true } },
          },
          orderBy: { joinedAt: "asc" },
        },
        files: {
          include: {
            _count: {
              select: { versions: true },
            },
            versions: {
              orderBy: { version: "desc" },
              take: 1,
              select: { createdAt: true },
            },
          },
          orderBy: { name: "asc" },
        },
      },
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
        { error: { message: "Access denied. Only project members can access this project.", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    // Map `createdAt` of the latest version to `updatedAt` for files
    const data = {
      ...project,
      files: project.files.map((f) => ({
        id: f.id,
        name: f.name,
        projectId: f.projectId,
        createdAt: f.createdAt,
        updatedAt: f.versions[0]?.createdAt ?? f.updatedAt,
        versionCount: f._count.versions,
      })),
    };

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch project", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── PATCH — Atualizar projeto ───

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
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
        { error: { message: "Only the project owner can update settings", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = updateProjectSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const updated = await prisma.project.update({
      where: { id: params.id },
      data: parsed.data,
    });

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to update project", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── DELETE — Excluir projeto ───

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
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
        { error: { message: "Only the project owner can delete the project", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    await prisma.project.delete({
      where: { id: params.id },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to delete project", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
