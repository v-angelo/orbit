"use client";

import { useEffect, useState } from "react";

import type { OrbitSocket } from "@/services/socket.service";

interface TypingUpdateEvent {
  communityId: string;
  channelId: string;
  userId: string;
  isTyping: boolean;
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
  const [typingUserIds, setTypingUserIds] = useState<string[]>([]);

  useEffect(() => {
    setTypingUserIds([]);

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

      setTypingUserIds((previous) => {
        if (event.isTyping) {
          if (previous.includes(event.userId)) return previous;

          return [...previous, event.userId];
        }

        return previous.filter((id) => id !== event.userId);
      });
    };

    const handleDisconnect = () => {
      setTypingUserIds([]);
    };

    socket.on("typing:update", handleTypingUpdate);
    socket.on("disconnect", handleDisconnect);

    return () => {
      socket.off("typing:update", handleTypingUpdate);
      socket.off("disconnect", handleDisconnect);
    };
  }, [socket, isConnected, communityId, channelId, userId]);

  return typingUserIds;
}
