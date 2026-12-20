"use client";

import { useCallback, useRef, useState } from "react";

import type { MockMessage } from "@/constants/mock-data";
import type { Channel } from "@/services/channel.service";
import type { OrbitSocket } from "@/services/socket.service";

import {
  sendMessage as sendMessageRequest,
  updateMessage as updateMessageRequest,
  deleteMessage as deleteMessageRequest,
  toggleMessageReaction as toggleMessageReactionRequest,
} from "@/services/message.service";

import { mapBackendMessage } from "./messages/message-mapper";
import { useMessageSocket } from "./messages/use-message-socket";
import { useMessageFetch } from "./messages/use-message-fetch";

interface UseMessageDataProps {
  communityId: string;
  channelId: string;
  channels: Channel[];
  userId?: string;
  socket: OrbitSocket | null;
}

export function useMessageData({
  communityId,
  channelId,
  channels,
  userId,
  socket,
}: UseMessageDataProps) {
  const [messages, setMessages] = useState<Record<string, MockMessage[]>>({});
  const [replyToMessage, setReplyToMessage] = useState<MockMessage | null>(null);

  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);

  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [isLoadingMoreMessages, setIsLoadingMoreMessages] = useState(false);

  const isLoadingMoreRef = useRef(false);
  const activeChannelRef = useRef(channelId);

  activeChannelRef.current = channelId;

  const selectedChannel = channels.find((channel) => channel.id === channelId);

  // Handle realtime message events.
  useMessageSocket({
    socket,
    communityId,
    userId,
    setMessages,
    setReplyToMessage,
  });

  // Handle initial message loading, refreshing, and pagination.
  const { refreshMessages, loadMoreMessages } = useMessageFetch({
    communityId,
    channelId,
    channels,
    userId,
    setMessages,
    setIsLoadingMessages,
    setMessageError,
    nextCursor,
    setNextCursor,
    hasMoreMessages,
    setHasMoreMessages,
    setIsLoadingMoreMessages,
    isLoadingMoreRef,
    activeChannelRef,
  });

  // Send a new message.
  const sendMessage = async (content: string) => {
    const trimmedContent = content.trim();

    if (
      !trimmedContent ||
      !communityId ||
      !channelId ||
      !userId ||
      selectedChannel?.type !== "text"
    ) {
      return;
    }

    const targetCommunityId = communityId;
    const targetChannelId = channelId;
    const currentReply = replyToMessage;

    setMessageError(null);

    try {
      const createdMessage = await sendMessageRequest(targetCommunityId, targetChannelId, {
        content: trimmedContent,
        replyTo: currentReply?.id ?? null,
      });

      const mappedMessage = mapBackendMessage(createdMessage, userId);

      setMessages((previousMessages) => {
        const existingMessages = previousMessages[targetChannelId] ?? [];

        // Prevent duplicates if the Socket.IO event arrived first.
        if (existingMessages.some((message) => message.id === mappedMessage.id)) {
          return previousMessages;
        }

        return {
          ...previousMessages,
          [targetChannelId]: [...existingMessages, mappedMessage],
        };
      });

      setReplyToMessage((current) => (current?.id === currentReply?.id ? null : current));
    } catch (error) {
      console.error("Send message error:", error);

      setMessageError(error instanceof Error ? error.message : "Unable to send message.");
    }
  };

  // Start replying to a message.
  const startReply = (messageId: string) => {
    const message = (messages[channelId] ?? []).find((item) => item.id === messageId);

    if (message) {
      setReplyToMessage(message);
    }
  };

  // Cancel the current reply.
  const cancelReply = useCallback(() => {
    setReplyToMessage(null);
  }, []);

  // Toggle a reaction on a message.
  const toggleReaction = async (messageId: string, emoji: string) => {
    if (!communityId || !channelId || !userId) {
      return;
    }

    const targetCommunityId = communityId;
    const targetChannelId = channelId;

    setMessageError(null);

    try {
      const reactions = await toggleMessageReactionRequest(
        targetCommunityId,
        targetChannelId,
        messageId,
        emoji,
      );

      setMessages((previousMessages) => ({
        ...previousMessages,
        [targetChannelId]: (previousMessages[targetChannelId] ?? []).map((message) =>
          message.id === messageId
            ? {
                ...message,
                reactions,
              }
            : message,
        ),
      }));
    } catch (error) {
      console.error("Toggle reaction error:", error);

      setMessageError(error instanceof Error ? error.message : "Unable to update reaction.");
    }
  };

  // Edit an existing message.
  const editMessage = async (messageId: string, content: string) => {
    const trimmedContent = content.trim();

    if (!trimmedContent || !communityId || !channelId || !userId) {
      return;
    }

    const targetCommunityId = communityId;
    const targetChannelId = channelId;

    setMessageError(null);

    try {
      const updatedMessage = await updateMessageRequest(
        targetCommunityId,
        targetChannelId,
        messageId,
        { content: trimmedContent },
      );

      setMessages((previousMessages) => {
        const existingMessage = (previousMessages[targetChannelId] ?? []).find(
          (message) => message.id === messageId,
        );

        const mappedMessage = mapBackendMessage(updatedMessage, userId, existingMessage);

        return {
          ...previousMessages,
          [targetChannelId]: (previousMessages[targetChannelId] ?? []).map((message) =>
            message.id === messageId ? mappedMessage : message,
          ),
        };
      });
    } catch (error) {
      console.error("Edit message error:", error);

      setMessageError(error instanceof Error ? error.message : "Unable to edit message.");
    }
  };

  // Delete a message and remove any replies referencing it.
  const deleteMessage = async (messageId: string) => {
    if (!communityId || !channelId) return;

    const targetCommunityId = communityId;
    const targetChannelId = channelId;

    setMessageError(null);

    try {
      await deleteMessageRequest(targetCommunityId, targetChannelId, messageId);

      setMessages((previousMessages) => ({
        ...previousMessages,
        [targetChannelId]: (previousMessages[targetChannelId] ?? [])
          .filter((message) => message.id !== messageId)
          .map((message) => {
            if (message.replyTo?.messageId !== messageId) {
              return message;
            }

            const { replyTo: _replyTo, ...remainingMessage } = message;

            return remainingMessage;
          }),
      }));

      setReplyToMessage((currentReply) => (currentReply?.id === messageId ? null : currentReply));
    } catch (error) {
      console.error("Delete message error:", error);

      setMessageError(error instanceof Error ? error.message : "Unable to delete message.");
    }
  };

  return {
    messages,
    replyToMessage,
    isLoadingMessages,
    isLoadingMoreMessages,
    hasMoreMessages,
    messageError,
    refreshMessages,
    loadMoreMessages,
    sendMessage,
    startReply,
    cancelReply,
    toggleReaction,
    editMessage,
    deleteMessage,
  };
}
