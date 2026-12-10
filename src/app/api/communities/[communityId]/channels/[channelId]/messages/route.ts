import { NextRequest, NextResponse } from "next/server";

import {
  createCommunityChannelMessageController,
  getCommunityChannelMessagesController,
} from "@/controllers/message.controller";

import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{
    communityId: string;
    channelId: string;
  }>;
}

export async function GET(request: NextRequest, context: RouteContext) {
  try {
    const token = request.cookies.get("orbit_token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Authentication required" }, { status: 401 });
    }

    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json({ message: "Invalid or expired token" }, { status: 401 });
    }

    const { communityId, channelId } = await context.params;
    const cursor = request.nextUrl.searchParams.get("cursor") ?? undefined;

    return getCommunityChannelMessagesController(communityId, channelId, payload.userId, cursor);
  } catch (error) {
    console.error("Get messages route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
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

    const { communityId, channelId } = await context.params;

    return createCommunityChannelMessageController(request, communityId, channelId, payload.userId);
  } catch (error) {
    console.error("Create message route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
