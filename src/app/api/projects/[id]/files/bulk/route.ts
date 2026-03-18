import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const EXTENSIONS = [
  ".js", ".ts", ".jsx", ".tsx", ".py", ".go", ".rs", ".java", 
  ".cs", ".cpp", ".php", ".rb", ".swift", ".kt", ".md", ".json", 
  ".html", ".css"
];

const bulkFileSchema = z.array(
  z.object({
    name: z.string().min(1).max(200).refine(
      (name) => EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext)),
      { message: "File name must end with a supported extension" }
    ),
    code: z.string().max(500000), // ~500KB max per file to prevent abuse
    note: z.string().optional(),
  })
).max(100); // Max 100 files per upload batch

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required" } },
        { status: 401 }
      );
    }

    const project = await prisma.project.findUnique({
      where: { id: params.id },
      select: { ownerId: true, members: { select: { userId: true } } },
    });

    if (!project) {
      return NextResponse.json(
        { error: { message: "Project not found" } },
        { status: 404 }
      );
    }

    const isMember = project.ownerId === session.user.id || project.members.some((m) => m.userId === session.user?.id);
    if (!isMember) {
      return NextResponse.json(
        { error: { message: "Access denied." } },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = bulkFileSchema.safeParse(body.files);

    if (!parsed.success) {
      return NextResponse.json(
        { error: { message: "Arquivos inválidos ou você tentou subir mais de 100 arquivos de uma vez. Extensões suportadas: " + EXTENSIONS.join(", ") } },
        { status: 400 }
      );
    }

    const filesToCreate = parsed.data;

    if (filesToCreate.length === 0) {
       return NextResponse.json({ data: { message: "No compatible files to upload" } }, { status: 200 });
    }

    // Usaremos uma transaction do Prisma para inserir tudo com rollback seguro
    const authorId = session.user!.id as string;
    const createdFiles = await prisma.$transaction(
      filesToCreate.map((fileData) => {
        return prisma.projectFile.create({
          data: {
            projectId: params.id,
            name: fileData.name,
            versions: {
              create: {
                version: 1,
                authorId: authorId,
                code: fileData.code,
                note: fileData.note ?? "Initial upload from folder",
              }
            }
          },
          include: {
            versions: true
          }
        });
      })
    );

    return NextResponse.json({ data: { count: createdFiles.length } }, { status: 201 });
  } catch (error: any) {
    console.error("Bulk Upload Error:", error);
    return NextResponse.json(
      { error: { message: "Failed to upload folder" } },
      { status: 500 }
    );
  }
}
