"use client";

import { useEffect, useState } from "react";

import type { OrbitSocket } from "@/services/socket.service";

interface TypingUpdateEvent {
  communityId: string;
  channelId: string;
  userId: string;
  username: string;
  displayName: string;
  isTyping: boolean;
}

interface TypingUser {
  id: string;
  username: string;
  displayName: string;
}

interface UseTypingIndicatorsProps {
  socket: OrbitSocket | null;
  isConnected: boolean;
  communityId: string;
  channelId: string;
  userId?: string;
}

export function useTypingIndicators({
  socket,
  isConnected,
  communityId,
  channelId,
  userId,
}: UseTypingIndicatorsProps) {
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);

  useEffect(() => {
    setTypingUsers([]);

    if (!socket || !isConnected || !communityId || !channelId || !userId) {
      return;
    }

    const handleTypingUpdate = (event: TypingUpdateEvent) => {
      if (
        event.communityId !== communityId ||
        event.channelId !== channelId ||
        !event.userId ||
        event.userId === userId
      ) {
        return;
      }

      setTypingUsers((previous) => {
        if (event.isTyping) {
          const existingUser = previous.some((user) => user.id === event.userId);

          if (existingUser) return previous;

          return [
            ...previous,
            {
              id: event.userId,
              username: event.username,
              displayName: event.displayName || event.username,
            },
          ];
        }

        return previous.filter((user) => user.id !== event.userId);
      });
    };

    const handleDisconnect = () => {
      setTypingUsers([]);
    };

    socket.on("typing:update", handleTypingUpdate);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("typing:update", handleTypingUpdate);
      socket.off("disconnect", handleDisconnect);
    };
  }, [socket, isConnected, communityId, channelId, userId]);

  return typingUsers;
}
