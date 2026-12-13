import { io, type Socket } from "socket.io-client";

export type OrbitSocket = Socket;

export function createSocket(): OrbitSocket {
  const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:4000";

  return io(socketUrl, {
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 5000,

    // Fetch a fresh socket token for every connection attempt.
    auth: (callback) => {
      fetch("/api/auth/socket-token", {
        method: "POST",
        cache: "no-store",
      })
        .then(async (response) => {
          if (!response.ok) {
            throw new Error("Unable to authenticate socket connection.");
          }

          return response.json();
        })
        .then((data: { token: string }) => {
          callback({ token: data.token });
        })
        .catch((error) => {
          console.error("Socket authentication error:", error);
          callback({ token: "" });
        });
    },
  });
}
