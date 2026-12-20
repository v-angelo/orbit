import { useEffect, type Dispatch, type SetStateAction } from "react";

import type { MockMessage } from "@/constants/mock-data";
import type { OrbitSocket } from "@/services/socket.service";
import type { Message } from "@/services/message.service";

import { formatEditedAt, mapBackendMessage } from "./message-mapper";

interface UseMessageSocketProps {
  socket: OrbitSocket | null;
  communityId: string;
  userId?: string;
  setMessages: Dispatch<SetStateAction<Record<string, MockMessage[]>>>;
  setReplyToMessage: Dispatch<SetStateAction<MockMessage | null>>;
}

export function useMessageSocket({
  socket,
  communityId,
  userId,
  setMessages,
  setReplyToMessage,
}: UseMessageSocketProps) {
  useEffect(() => {
    if (!socket || !userId) return;

    const handleMessageCreated = (event: {
      communityId: string;
      channelId: string;
      message: Message;
    }) => {
      if (event.communityId !== communityId || !event.channelId || !event.message?._id) {
        return;
      }

      const targetChannelId = event.channelId;
      const incomingMessage = mapBackendMessage(event.message, userId);

      setMessages((previousMessages) => {
        const existingMessages = previousMessages[targetChannelId] ?? [];

        // The sender may already have added this message through REST.
        if (existingMessages.some((message) => message.id === incomingMessage.id)) {
          return previousMessages;
        }

        return {
          ...previousMessages,
          [targetChannelId]: [...existingMessages, incomingMessage],
        };
      });
    };

    const handleMessageUpdated = (event: {
      communityId: string;
      channelId: string;
      messageId: string;
      content: string;
      edited: boolean;
      updatedAt: string;
    }) => {
      if (event.communityId !== communityId || !event.channelId || !event.messageId) {
        return;
      }

      setMessages((previousMessages) => ({
        ...previousMessages,
        [event.channelId]: (previousMessages[event.channelId] ?? []).map((message) =>
          message.id === event.messageId
            ? {
                ...message,
                content: event.content,
                isEdited: event.edited,
                editedAt: formatEditedAt(event.updatedAt),
              }
            : message,
        ),
      }));
    };

    const handleMessageReaction = (event: {
      communityId: string;
      channelId: string;
      messageId: string;
      reactions: {
        emoji: string;
        users: string[];
      }[];
    }) => {
      if (event.communityId !== communityId || !event.channelId || !event.messageId) {
        return;
      }

      const reactions = event.reactions.map((reaction) => ({
        emoji: reaction.emoji,
        count: reaction.users.length,
        reacted: reaction.users.includes(userId),
      }));

      setMessages((previousMessages) => ({
        ...previousMessages,
        [event.channelId]: (previousMessages[event.channelId] ?? []).map((message) =>
          message.id === event.messageId
            ? {
                ...message,
                reactions,
              }
            : message,
        ),
      }));
    };

    const handleMessageDeleted = (event: {
      communityId: string;
      channelId: string;
      messageId: string;
    }) => {
      if (event.communityId !== communityId || !event.channelId || !event.messageId) {
        return;
      }

      setMessages((previousMessages) => ({
        ...previousMessages,
        [event.channelId]: (previousMessages[event.channelId] ?? [])
          .filter((message) => message.id !== event.messageId)
          .map((message) => {
            if (message.replyTo?.messageId !== event.messageId) {
              return message;
            }

            const { replyTo: _replyTo, ...remainingMessage } = message;

            return remainingMessage;
          }),
      }));

      setReplyToMessage((currentReply) =>
        currentReply?.id === event.messageId ? null : currentReply,
      );
    };

    socket.on("message:created", handleMessageCreated);
    socket.on("message:updated", handleMessageUpdated);
    socket.on("message:reaction", handleMessageReaction);
    socket.on("message:deleted", handleMessageDeleted);

    return () => {
      socket.off("message:created", handleMessageCreated);
      socket.off("message:updated", handleMessageUpdated);
      socket.off("message:reaction", handleMessageReaction);
      socket.off("message:deleted", handleMessageDeleted);
    };
  }, [socket, communityId, userId, setMessages, setReplyToMessage]);
}
