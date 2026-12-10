import { NextRequest, NextResponse } from "next/server";

import { toggleMessageReactionController } from "@/controllers/message.controller";
import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{
    communityId: string;
    channelId: string;
    messageId: string;
  }>;
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const token = request.cookies.get("orbit_token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Authentication required" }, { status: 401 });
    }

    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json({ message: "Invalid or expired token" }, { status: 401 });
    }

    const { communityId, channelId, messageId } = await context.params;

    return toggleMessageReactionController(
      request,
      communityId,
      channelId,
      messageId,
      payload.userId,
    );
  } catch (error) {
    console.error("Toggle message reaction route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
