import { NextRequest, NextResponse } from "next/server";

import { verifyToken } from "@/lib/auth";
import {
  createCommunityController,
  getUserCommunitiesController,
} from "@/controllers/community.controller";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const token = request.cookies.get("orbit_token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Authentication required" }, { status: 401 });
    }

    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json({ message: "Invalid or expired token" }, { status: 401 });
    }

    return createCommunityController(request, payload.userId);
  } catch (error) {
    console.error("Create community route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.cookies.get("orbit_token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Authentication required" }, { status: 401 });
    }

    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json({ message: "Invalid or expired token" }, { status: 401 });
    }

    return getUserCommunitiesController(payload.userId);
  } catch (error) {
    console.error("Get user communities route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
