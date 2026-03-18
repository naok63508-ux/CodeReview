import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { pusher } from "@/lib/pusher";

export async function POST(request: NextRequest) {
  try {
    const session = await auth();

    if (!session?.user?.id) {
      return NextResponse.json(
        { error: { message: "Authentication required", code: "UNAUTHORIZED" } },
        { status: 401 }
      );
    }

    const body = await request.formData();
    const socketId = body.get("socket_id") as string;
    const channel = body.get("channel_name") as string;

    if (!socketId || !channel) {
      return NextResponse.json(
        { error: { message: "Missing socket_id or channel_name", code: "BAD_REQUEST" } },
        { status: 400 }
      );
    }

    const authResponse = pusher.authorizeChannel(socketId, channel, {
      user_id: session.user.id,
    });

    return NextResponse.json(authResponse);
  } catch {
    return NextResponse.json(
      { error: { message: "Failed to authorize Pusher channel", code: "INTERNAL_ERROR" } },
      { status: 500 }
    );
  }
}
