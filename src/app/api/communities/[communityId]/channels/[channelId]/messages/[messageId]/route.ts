import { NextRequest, NextResponse } from "next/server";

import { deleteMessageController, updateMessageController } from "@/controllers/message.controller";
import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{
    communityId: string;
    channelId: string;
    messageId: string;
  }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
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

    return updateMessageController(request, communityId, channelId, messageId, payload.userId);
  } catch (error) {
    console.error("Update message route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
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

    return deleteMessageController(communityId, channelId, messageId, payload.userId);
  } catch (error) {
    console.error("Delete message route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
