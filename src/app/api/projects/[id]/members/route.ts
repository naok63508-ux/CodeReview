import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusher } from "@/lib/pusher";

// ─── Zod Schema ───

const addMemberSchema = z.object({
  username: z.string().min(1),
});

// ─── GET — Listar membros do projeto ───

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
        { error: { message: "Access denied", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const members = await prisma.projectMember.findMany({
      where: { projectId: params.id },
      include: {
        user: { select: { username: true, avatarUrl: true } },
      },
      orderBy: { joinedAt: "asc" },
    });

    const data = members.map((m) => ({
      id: m.id,
      userId: m.userId,
      username: m.user.username,
      avatarUrl: m.user.avatarUrl,
      role: m.role,
      joinedAt: m.joinedAt,
    }));

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to fetch members", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}

// ─── POST — Convidar membro ───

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
      include: { owner: { select: { username: true } } },
    });

    if (!project) {
      return NextResponse.json(
        { error: { message: "Project not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    if (project.ownerId !== session.user.id) {
      return NextResponse.json(
        { error: { message: "Only the project owner can invite members", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = addMemberSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const userToInvite = await prisma.user.findUnique({
      where: { username: parsed.data.username },
    });

    if (!userToInvite) {
      return NextResponse.json(
        { error: { message: "User not found", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    const existingMember = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: { projectId: params.id, userId: userToInvite.id },
      },
    });

    if (existingMember) {
      return NextResponse.json(
        { error: { message: "User is already a member of this project", code: "CONFLICT" } },
        { status: 409 }
      );
    }

    const newMember = await prisma.projectMember.create({
      data: {
        projectId: params.id,
        userId: userToInvite.id,
        role: "REVIEWER",
      },
      include: {
        user: { select: { username: true, avatarUrl: true } },
      },
    });

    // Notify the user via Pusher
    await pusher.trigger(`private-user-${userToInvite.id}`, "project:invite", {
      projectId: project.id,
      projectName: project.name,
      ownerUsername: project.owner.username,
    });

    const responseData = {
      id: newMember.id,
      userId: newMember.userId,
      username: newMember.user.username,
      avatarUrl: newMember.user.avatarUrl,
      role: newMember.role,
      joinedAt: newMember.joinedAt,
    };

    return NextResponse.json({ data: responseData }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to invite member", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
