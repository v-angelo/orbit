"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import type { MockMessage } from "@/constants/mock-data";
import type { Channel } from "@/services/channel.service";
import type { OrbitSocket } from "@/services/socket.service";

import {
  getChannelMessages,
  sendMessage as sendMessageRequest,
  updateMessage as updateMessageRequest,
  deleteMessage as deleteMessageRequest,
  toggleMessageReaction as toggleMessageReactionRequest,
  type Message,
} from "@/services/message.service";

interface UseMessageDataProps {
  communityId: string;
  channelId: string;
  channels: Channel[];
  userId?: string;
  socket: OrbitSocket | null;
}

function formatEditedAt(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();

  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  const isYesterday = (() => {
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 1);

    return (
      date.getFullYear() === yesterday.getFullYear() &&
      date.getMonth() === yesterday.getMonth() &&
      date.getDate() === yesterday.getDate()
    );
  })();

  const time = date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isSameDay) return time;

  if (isYesterday) return `Yesterday at ${time}`;

  const formattedDate = date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
  });

  return `${formattedDate} at ${time}`;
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
    createdAt: message.createdAt,
    content: message.content,
    avatar: message.sender._id === currentUserId ? "accent" : "neutral",
    avatarUrl: message.sender.avatar || undefined,
    reactions: message.reactions ?? existingMessage?.reactions ?? [],
    isOwn: message.sender._id === currentUserId,
    ...(message.edited && {
      isEdited: true,
      editedAt: formatEditedAt(message.updatedAt),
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

  const selectedChannel = channels.find((channel) => channel.id === channelId);

  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [isLoadingMoreMessages, setIsLoadingMoreMessages] = useState(false);

  const isLoadingMoreRef = useRef(false);
  const activeChannelRef = useRef(channelId);

  activeChannelRef.current = channelId;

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
  }, [socket, communityId, userId]);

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
      const fetchedPage = await getChannelMessages(communityId, channelId);

      setNextCursor(fetchedPage.nextCursor);
      setHasMoreMessages(fetchedPage.hasMore);

      setMessages((previousMessages) => ({
        ...previousMessages,
        [channelId]: fetchedPage.messages.map((message) =>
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

  const loadMoreMessages = useCallback(async () => {
    if (
      !communityId ||
      !channelId ||
      !userId ||
      !nextCursor ||
      !hasMoreMessages ||
      selectedChannel?.type !== "text" ||
      isLoadingMoreRef.current
    ) {
      return;
    }

    const targetCommunityId = communityId;
    const targetChannelId = channelId;
    const targetCursor = nextCursor;

    isLoadingMoreRef.current = true;
    setIsLoadingMoreMessages(true);
    setMessageError(null);

    try {
      const olderPage = await getChannelMessages(targetCommunityId, targetChannelId, targetCursor);

      // Ignore results if the user has switched channels.
      if (activeChannelRef.current !== targetChannelId) {
        return;
      }

      setMessages((previousMessages) => {
        const existingMessages = previousMessages[targetChannelId] ?? [];

        const olderMessages = olderPage.messages.map((message) =>
          mapBackendMessage(
            message,
            userId,
            existingMessages.find((existing) => existing.id === message._id),
          ),
        );

        // Older messages come first; existing messages follow.
        const combinedMessages = [...olderMessages, ...existingMessages];

        // Prevent duplicate messages.
        const uniqueMessages = Array.from(
          new Map(combinedMessages.map((message) => [message.id, message])).values(),
        );

        return {
          ...previousMessages,
          [targetChannelId]: uniqueMessages,
        };
      });

      setNextCursor(olderPage.nextCursor);
      setHasMoreMessages(olderPage.hasMore);
    } catch (error) {
      console.error("Load older messages error:", error);

      if (activeChannelRef.current === targetChannelId) {
        setMessageError(error instanceof Error ? error.message : "Unable to load older messages.");
      }
    } finally {
      if (activeChannelRef.current === targetChannelId) {
        isLoadingMoreRef.current = false;
        setIsLoadingMoreMessages(false);
      }
    }
  }, [communityId, channelId, userId, nextCursor, hasMoreMessages, selectedChannel]);

  // Automatically load messages when the selected text channel changes.
  useEffect(() => {
    let cancelled = false;

    setNextCursor(null);
    setHasMoreMessages(false);
    setIsLoadingMoreMessages(false);
    isLoadingMoreRef.current = false;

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
        const fetchedPage = await getChannelMessages(communityId, channelId);

        if (cancelled) return;

        setNextCursor(fetchedPage.nextCursor);
        setHasMoreMessages(fetchedPage.hasMore);

        setMessages((previousMessages) => ({
          ...previousMessages,
          [channelId]: fetchedPage.messages.map((message) =>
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

      setMessages((previousMessages) => {
        const existingMessages = previousMessages[targetChannelId] ?? [];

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

  const startReply = (messageId: string) => {
    const message = (messages[channelId] ?? []).find((item) => item.id === messageId);

    if (message) {
      setReplyToMessage(message);
    }
  };

  const cancelReply = useCallback(() => {
    setReplyToMessage(null);
  }, []);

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
