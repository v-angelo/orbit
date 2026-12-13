import type { Socket } from "socket.io";

import { verifySocketToken } from "../../src/lib/socket-auth";

export async function authenticateSocket(socket: Socket, next: (error?: Error) => void) {
  try {
    const token = socket.handshake.auth?.token;

    if (typeof token !== "string" || !token) {
      return next(new Error("Authentication required."));
    }

    const payload = await verifySocketToken(token);

    if (!payload) {
      return next(new Error("Invalid or expired socket token."));
    }

    socket.data.userId = payload.userId;

    next();
  } catch (error) {
    console.error("Socket authentication error:", error);

    next(new Error("Socket authentication failed."));
  }
}
