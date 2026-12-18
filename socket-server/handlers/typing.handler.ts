import type { Socket } from "socket.io";

import User from "../../src/models/user.model";

interface TypingPayload {
  communityId: string;
  channelId: string;
}

interface TypingUpdateEvent extends TypingPayload {
  userId: string;
  username: string;
  displayName: string;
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
    value.communityId.length > 0 &&
    typeof value.channelId === "string" &&
    value.channelId.length > 0
  );
}

export function registerTypingHandlers(socket: Socket) {
  const userId = socket.data.userId as string;

  let activeRoom: string | null = null;
  let activeUser: Pick<TypingUpdateEvent, "username" | "displayName"> | null = null;

  let typingTimeout: ReturnType<typeof setTimeout> | null = null;
  let typingRequestId = 0;

  const stopTyping = (room = activeRoom) => {
    if (!room) return;

    typingRequestId++;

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
      username: activeUser?.username ?? "",
      displayName: activeUser?.displayName ?? "",
      isTyping: false,
    };

    if (activeRoom === null) {
      activeUser = null;
    }

    socket.to(room).emit("typing:update", event);
  };

  socket.on("typing:start", async (payload: TypingPayload) => {
    if (!isValidPayload(payload)) return;

    const room = getChannelRoom(payload.communityId, payload.channelId);

    // Only allow typing in a room this socket has joined.
    if (!socket.rooms.has(room)) return;

    // Stop typing in the previous room if the user switched channels.
    if (activeRoom && activeRoom !== room) {
      stopTyping(activeRoom);
    }

    if (activeRoom !== room) {
      const requestId = ++typingRequestId;

      try {
        const user = await User.findById(userId).select("username displayName").lean();

        // Ignore outdated requests or users who have left the room.
        if (requestId !== typingRequestId || !socket.rooms.has(room)) {
          return;
        }

        if (!user) return;

        activeUser = {
          username: user.username,
          displayName: user.displayName || user.username,
        };

        activeRoom = room;

        socket.to(room).emit("typing:update", {
          ...payload,
          userId,
          ...activeUser,
          isTyping: true,
        } satisfies TypingUpdateEvent);
      } catch (error) {
        console.error("Unable to retrieve typing user:", error);
        return;
      }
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
