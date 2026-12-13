import { NextResponse } from "next/server";
import { cookies } from "next/headers";

import { verifyToken } from "@/lib/auth";
import { createSocketToken } from "@/lib/socket-auth";

export const runtime = "nodejs";

export async function POST() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("orbit_token")?.value;

    if (!token) {
      return NextResponse.json({ message: "Authentication required." }, { status: 401 });
    }

    const payload = await verifyToken(token);

    if (!payload) {
      return NextResponse.json({ message: "Invalid or expired session." }, { status: 401 });
    }

    const socketToken = await createSocketToken(payload.userId);

    return NextResponse.json({
      token: socketToken,
    });
  } catch (error) {
    console.error("Socket token generation error:", error);

    return NextResponse.json(
      { message: "Unable to authenticate socket connection." },
      { status: 500 },
    );
  }
}
