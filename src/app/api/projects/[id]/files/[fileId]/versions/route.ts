import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { pusher } from "@/lib/pusher";

// ─── Zod Schema ───

const createVersionSchema = z.object({
  code: z.string().min(10).max(10000),
  note: z.string().optional(),
});

// ─── POST — Criar nova versão de um arquivo ───

export async function POST(request: NextRequest, { params }: { params: { id: string; fileId: string } }) {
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
        { error: { message: "Access denied. Only members can create file versions.", code: "FORBIDDEN" } },
        { status: 403 }
      );
    }

    const file = await prisma.projectFile.findUnique({
      where: { id: params.fileId },
      include: { versions: { orderBy: { version: "desc" }, take: 1 } },
    });

    if (!file || file.projectId !== params.id) {
      return NextResponse.json(
        { error: { message: "File not found in this project", code: "NOT_FOUND" } },
        { status: 404 }
      );
    }

    const body = await request.json();
    const parsed = createVersionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: parsed.error.issues[0].message, code: "VALIDATION_ERROR" } },
        { status: 400 }
      );
    }

    const nextVersionNumber = (file.versions[0]?.version ?? 0) + 1;

    const newVersion = await prisma.fileVersion.create({
      data: {
        fileId: params.fileId,
        code: parsed.data.code,
        note: parsed.data.note ?? null,
        authorId: session.user.id,
        version: nextVersionNumber,
      },
    });

    const author = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { username: true },
    });

    // Notify the project members via Pusher
    await pusher.trigger(`private-project-${params.id}`, "version:new", {
      fileId: file.id,
      fileName: file.name,
      version: nextVersionNumber,
      authorUsername: author?.username ?? "Unknown",
    });

    return NextResponse.json({ data: newVersion }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to create file version", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
