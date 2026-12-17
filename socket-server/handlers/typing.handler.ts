import type { Server, Socket } from "socket.io";

interface TypingPayload {
  communityId: string;
  channelId: string;
}

interface TypingUpdateEvent extends TypingPayload {
  userId: string;
  isTyping: boolean;
}

const TYPING_TIMEOUT = 4000;

function getChannelRoom(communityId: string, channelId: string) {
  return `community:${communityId}:channel:${channelId}`;
}

function isValidPayload(payload: unknown): payload is TypingPayload {
  if (typeof payload !== "object" || payload === null) return false;

  const value = payload as Record<string, unknown>;

  return (
    typeof value.communityId === "string" &&
    typeof value.channelId === "string" &&
    value.communityId.length > 0 &&
    value.channelId.length > 0
  );
}

export function registerTypingHandlers(socket: Socket, io: Server) {
  const userId = socket.data.userId as string;

  let activeRoom: string | null = null;
  let typingTimeout: ReturnType<typeof setTimeout> | null = null;

  const stopTyping = (room = activeRoom) => {
    if (!room) return;

    if (typingTimeout) {
      clearTimeout(typingTimeout);
      typingTimeout = null;
    }

    if (activeRoom === room) {
      activeRoom = null;
    }

    const [communityId, channelId] = room.replace("community:", "").split(":channel:");

    const event: TypingUpdateEvent = {
      communityId,
      channelId,
      userId,
      isTyping: false,
    };

    socket.to(room).emit("typing:update", event);
  };

  socket.on("typing:start", (payload: TypingPayload) => {
    if (!isValidPayload(payload)) return;

    const room = getChannelRoom(payload.communityId, payload.channelId);

    // Only allow typing in a room this socket has joined.
    if (!socket.rooms.has(room)) return;

    // Stop typing in the previous room if the user switched channels.
    if (activeRoom && activeRoom !== room) {
      stopTyping(activeRoom);
    }

    if (activeRoom !== room) {
      activeRoom = room;

      socket.to(room).emit("typing:update", {
        ...payload,
        userId,
        isTyping: true,
      } satisfies TypingUpdateEvent);
    }

    // Refresh the timeout whenever another start event arrives.
    if (typingTimeout) clearTimeout(typingTimeout);

    typingTimeout = setTimeout(() => {
      stopTyping(room);
    }, TYPING_TIMEOUT);
  });

  socket.on("typing:stop", (payload: TypingPayload) => {
    if (!isValidPayload(payload)) return;

    const room = getChannelRoom(payload.communityId, payload.channelId);

    if (activeRoom === room) {
      stopTyping(room);
    }
  });

  socket.on("disconnect", () => {
    stopTyping();
  });
}
