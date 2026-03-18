import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ─── GET — Obter versão completa com comentários ───

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; fileId: string; versionId: string } }
) {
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
        { error: { message: "Access denied. Only members can view file versions.", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const version = await prisma.fileVersion.findUnique({
      where: { id: params.versionId },
      include: {
        author: { select: { username: true, avatarUrl: true } },
        comments: {
          where: { parentId: null },
          include: {
            author: { select: { id: true, username: true, name: true, avatarUrl: true } },
            replies: {
              include: {
                author: { select: { id: true, username: true, name: true, avatarUrl: true } },
                reactions: true,
              },
              orderBy: { createdAt: "asc" },
            },
            reactions: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!version || version.fileId !== params.fileId) {
      return NextResponse.json(
        { error: { message: "Version not found or does not belong to this file", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    return NextResponse.json({ data: version });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch version", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
