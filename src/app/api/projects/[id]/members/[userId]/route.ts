import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// ─── DELETE — Remover membro do projeto ───

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string; userId: string } }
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
      select: { ownerId: true },
    });

    if (!project) {
      return NextResponse.json(
        { error: { message: "Project not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    const memberToDelete = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId: params.id, userId: params.userId },
      },
    });

    if (!memberToDelete) {
      return NextResponse.json(
        { error: { message: "Member not found in this project", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    const isOwner = project.ownerId === session.user.id;
    const isSelf = params.userId === session.user.id;

    if (!isOwner && !isSelf) {
      return NextResponse.json(
        { error: { message: "Access denied. Only the project owner can remove other members.", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    if (isOwner && params.userId === session.user.id) {
      return NextResponse.json(
        { error: { message: "Owner cannot leave the project without transferring ownership or deleting the project.", code: "BAD_REQUEST" } },
        { status: 400 }
      );
    }

    await prisma.projectMember.delete({
      where: {
        projectId_userId: { projectId: params.id, userId: params.userId },
      },
    });

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to remove member", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
