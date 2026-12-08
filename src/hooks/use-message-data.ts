"use client";

import { useCallback, useEffect, useState } from "react";

import type { MockMessage } from "@/constants/mock-data";
import type { Channel } from "@/services/channel.service";

import {
  getChannelMessages,
  sendMessage as sendMessageRequest,
  updateMessage as updateMessageRequest,
  deleteMessage as deleteMessageRequest,
  type Message,
} from "@/services/message.service";

interface UseMessageDataProps {
  communityId: string;
  channelId: string;
  channels: Channel[];
  userId?: string;
}

// Convert backend messages into the format used by existing chat components.
function mapBackendMessage(
  message: Message,
  currentUserId: string,
  existingMessage?: MockMessage,
): MockMessage {
  const author = message.sender.displayName || message.sender.username;

  const initials = author
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return {
    id: message._id,
    author,
    initials,
    timestamp: new Date(message.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    content: message.content,
    avatar: message.sender._id === currentUserId ? "accent" : "neutral",
    avatarUrl: message.sender.avatar || undefined,
    reactions: existingMessage?.reactions ?? [],
    isOwn: message.sender._id === currentUserId,
    ...(message.edited && {
      isEdited: true,
      editedAt: new Date(message.updatedAt).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    }),
    ...(message.replyTo && {
      replyTo: {
        messageId: message.replyTo._id,
        author: message.replyTo.sender.displayName || message.replyTo.sender.username,
        content: message.replyTo.content,
      },
    }),
  };
}

export function useMessageData({ communityId, channelId, channels, userId }: UseMessageDataProps) {
  const [messages, setMessages] = useState<Record<string, MockMessage[]>>({});
  const [replyToMessage, setReplyToMessage] = useState<MockMessage | null>(null);

  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);

  const selectedChannel = channels.find((channel) => channel.id === channelId);

  const refreshMessages = useCallback(async () => {
    if (!communityId || !channelId || !userId) {
      setIsLoadingMessages(false);
      return;
    }

    const channel = channels.find((item) => item.id === channelId);

    if (!channel || channel.type !== "text") {
      setIsLoadingMessages(false);
      setMessageError(null);
      return;
    }

    setIsLoadingMessages(true);
    setMessageError(null);

    try {
      const fetchedMessages = await getChannelMessages(communityId, channelId);

      setMessages((previousMessages) => ({
        ...previousMessages,
        [channelId]: fetchedMessages.map((message) =>
          mapBackendMessage(
            message,
            userId,
            previousMessages[channelId]?.find(
              (existingMessage) => existingMessage.id === message._id,
            ),
          ),
        ),
      }));
    } catch (error) {
      console.error("Fetch messages error:", error);

      setMessageError(error instanceof Error ? error.message : "Unable to load messages.");
    } finally {
      setIsLoadingMessages(false);
    }
  }, [communityId, channelId, channels, userId]);

  // Automatically load messages when the selected text channel changes.
  useEffect(() => {
    let cancelled = false;

    const loadMessages = async () => {
      if (!communityId || !channelId || !userId || !selectedChannel) {
        setIsLoadingMessages(false);
        return;
      }

      if (selectedChannel.type !== "text") {
        setIsLoadingMessages(false);
        setMessageError(null);
        return;
      }

      setIsLoadingMessages(true);
      setMessageError(null);

      try {
        const fetchedMessages = await getChannelMessages(communityId, channelId);

        if (cancelled) return;

        setMessages((previousMessages) => ({
          ...previousMessages,
          [channelId]: fetchedMessages.map((message) =>
            mapBackendMessage(
              message,
              userId,
              previousMessages[channelId]?.find(
                (existingMessage) => existingMessage.id === message._id,
              ),
            ),
          ),
        }));
      } catch (error) {
        if (cancelled) return;

        console.error("Fetch messages error:", error);

        setMessageError(error instanceof Error ? error.message : "Unable to load messages.");
      } finally {
        if (!cancelled) {
          setIsLoadingMessages(false);
        }
      }
    };

    void loadMessages();

    return () => {
      cancelled = true;
    };
  }, [communityId, channelId, selectedChannel, userId]);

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

      setMessages((previousMessages) => ({
        ...previousMessages,
        [targetChannelId]: [...(previousMessages[targetChannelId] ?? []), mappedMessage],
      }));

      setReplyToMessage((current) => (current?.id === currentReply?.id ? null : current));
    } catch (error) {
      console.error("Send message error:", error);

      setMessageError(error instanceof Error ? error.message : "Unable to send message.");
    }
  };

  const startReply = (messageId: string) => {
    const message = (messages[channelId] ?? []).find((item) => item.id === messageId);

    if (message) {
      setReplyToMessage(message);
    }
  };

  const cancelReply = useCallback(() => {
    setReplyToMessage(null);
  }, []);

  // Reactions remain local-only for now.
  const toggleReaction = (messageId: string, emoji: string) => {
    setMessages((previousMessages) => ({
      ...previousMessages,
      [channelId]: (previousMessages[channelId] ?? []).map((message) => {
        if (message.id !== messageId) return message;

        const existingReaction = message.reactions.find((reaction) => reaction.emoji === emoji);

        if (!existingReaction) {
          return {
            ...message,
            reactions: [...message.reactions, { emoji, count: 1, reacted: true }],
          };
        }

        if (existingReaction.reacted) {
          return {
            ...message,
            reactions: message.reactions
              .map((reaction) =>
                reaction.emoji === emoji
                  ? {
                      ...reaction,
                      count: reaction.count - 1,
                      reacted: false,
                    }
                  : reaction,
              )
              .filter((reaction) => reaction.count > 0),
          };
        }

        return {
          ...message,
          reactions: message.reactions.map((reaction) =>
            reaction.emoji === emoji
              ? {
                  ...reaction,
                  count: reaction.count + 1,
                  reacted: true,
                }
              : reaction,
          ),
        };
      }),
    }));
  };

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
    messageError,
    refreshMessages,
    sendMessage,
    startReply,
    cancelReply,
    toggleReaction,
    editMessage,
    deleteMessage,
  };
}
