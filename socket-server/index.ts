import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";

import { Server } from "socket.io";

import connectDB from "../src/lib/mongodb";

import { authenticateSocket } from "./middleware/authenticate";
import { registerChannelHandlers } from "./handlers/channel.handler";
import { registerTypingHandlers } from "./handlers/typing.handler";

const PORT = Number(process.env.PORT) || 4000;

const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

const INTERNAL_SECRET = process.env.SOCKET_INTERNAL_SECRET;

interface InternalEventBase {
  communityId: string;
  channelId: string;
}

interface MessageCreatedEvent extends InternalEventBase {
  type: "message:created";
  message: Record<string, unknown>;
}

interface MessageUpdatedEvent extends InternalEventBase {
  type: "message:updated";
  messageId: string;
  content: string;
  edited: boolean;
  updatedAt: string;
}

interface MessageReactionEvent extends InternalEventBase {
  type: "message:reaction";
  messageId: string;
  reactions: {
    emoji: string;
    users: string[];
  }[];
}

interface MessageDeletedEvent extends InternalEventBase {
  type: "message:deleted";
  messageId: string;
}

type InternalEvent =
  MessageCreatedEvent | MessageUpdatedEvent | MessageReactionEvent | MessageDeletedEvent;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidInternalEvent(event: unknown): event is InternalEvent {
  if (!isRecord(event)) return false;

  if (
    typeof event.communityId !== "string" ||
    !event.communityId ||
    typeof event.channelId !== "string" ||
    !event.channelId
  ) {
    return false;
  }

  switch (event.type) {
    case "message:created":
      return isRecord(event.message);

    case "message:updated":
      return (
        typeof event.messageId === "string" &&
        typeof event.content === "string" &&
        typeof event.edited === "boolean" &&
        typeof event.updatedAt === "string"
      );

    case "message:reaction":
      return (
        typeof event.messageId === "string" &&
        Array.isArray(event.reactions) &&
        event.reactions.every(
          (reaction) =>
            isRecord(reaction) &&
            typeof reaction.emoji === "string" &&
            Array.isArray(reaction.users) &&
            reaction.users.every((userId) => typeof userId === "string"),
        )
      );

    case "message:deleted":
      return typeof event.messageId === "string";

    default:
      return false;
  }
}

const httpServer = createServer(async (request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");

  if (url.pathname !== "/internal/events" || request.method !== "POST") {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  if (!INTERNAL_SECRET) {
    response.writeHead(500);
    response.end("Internal event publishing is not configured");
    return;
  }

  const authorization = request.headers.authorization ?? "";
  const expectedAuthorization = `Bearer ${INTERNAL_SECRET}`;

  const providedBuffer = Buffer.from(authorization);
  const expectedBuffer = Buffer.from(expectedAuthorization);

  const isAuthorized =
    providedBuffer.length === expectedBuffer.length &&
    timingSafeEqual(providedBuffer, expectedBuffer);

  if (!isAuthorized) {
    response.writeHead(401);
    response.end("Unauthorized");
    return;
  }

  try {
    let body = "";

    for await (const chunk of request) {
      body += chunk.toString();

      if (body.length > 1_000_000) {
        response.writeHead(413);
        response.end("Payload too large");
        return;
      }
    }

    const event: unknown = JSON.parse(body);

    if (!isValidInternalEvent(event)) {
      response.writeHead(400);
      response.end("Invalid event payload");
      return;
    }

    const room = `community:${event.communityId}:channel:${event.channelId}`;

    // Broadcast the event to everyone currently in this channel.
    io.to(room).emit(event.type, event);

    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ success: true }));
  } catch (error) {
    console.error("Internal event publishing error:", error);

    response.writeHead(400);
    response.end("Invalid event request");
  }
});

const io = new Server(httpServer, {
  cors: {
    origin: CLIENT_URL,
    methods: ["GET", "POST"],
  },
});

io.use(authenticateSocket);

io.on("connection", (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  registerChannelHandlers(socket);
  registerTypingHandlers(socket, io);

  socket.on("disconnect", (reason) => {
    console.log(`Socket disconnected: ${socket.id} (${reason})`);
  });
});

async function startServer() {
  try {
    await connectDB();

    console.log("Socket server connected to MongoDB.");

    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(`Socket.IO server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start Socket.IO server:", error);
    process.exit(1);
  }
}

startServer();
