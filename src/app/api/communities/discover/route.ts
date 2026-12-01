import { NextRequest, NextResponse } from "next/server";

import { discoverCommunitiesController } from "@/controllers/community.controller";
import { verifyToken } from "@/lib/auth";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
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

    // Read pagination parameters
    const searchParams = request.nextUrl.searchParams;

    const page = Number(searchParams.get("page") ?? 1);
    const requestedLimit = Number(searchParams.get("limit") ?? 10);

    // Validate pagination parameters
    if (
      !Number.isInteger(page) ||
      page < 1 ||
      !Number.isInteger(requestedLimit) ||
      requestedLimit < 1
    ) {
      return NextResponse.json({ message: "Invalid pagination parameters" }, { status: 400 });
    }

    // Restrict the maximum page size
    const limit = Math.min(requestedLimit, 50);

    return discoverCommunitiesController(payload.userId, page, limit);
  } catch (error) {
    console.error("Discover communities route error:", error);

    return NextResponse.json({ message: "Something went wrong" }, { status: 500 });
  }
}
