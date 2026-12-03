import { NextRequest, NextResponse } from "next/server";

import {
  deleteCommunityChannelController,
  updateCommunityChannelController,
} from "@/controllers/channel.controller";
import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{
    communityId: string;
    channelId: string;
  }>;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    // Authenticate the user
    const token = request.cookies.get("orbit_token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Authentication required" }, { status: 401 });
    }

    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json({ message: "Invalid or expired token" }, { status: 401 });
    }

    const { communityId, channelId } = await context.params;

    return updateCommunityChannelController(request, communityId, channelId, payload.userId);
  } catch (error) {
    console.error("Update community channel route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    // Authenticate the user
    const token = request.cookies.get("orbit_token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Authentication required" }, { status: 401 });
    }

    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json({ message: "Invalid or expired token" }, { status: 401 });
    }

    const { communityId, channelId } = await context.params;

    return deleteCommunityChannelController(communityId, channelId, payload.userId);
  } catch (error) {
    console.error("Delete community channel route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
