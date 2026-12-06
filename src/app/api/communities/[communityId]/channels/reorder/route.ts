import { NextRequest, NextResponse } from "next/server";

import { reorderCommunityChannelsController } from "@/controllers/channel.controller";

import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{
    communityId: string;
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

    // Retrieve the dynamic route parameter
    const { communityId } = await context.params;

    return reorderCommunityChannelsController(request, communityId, payload.userId);
  } catch (error) {
    console.error("Reorder community channels route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
