import {
  useCallback,
  useEffect,
  type Dispatch,
  type MutableRefObject,
  type SetStateAction,
} from "react";

import type { MockMessage } from "@/constants/mock-data";
import type { Channel } from "@/services/channel.service";

import { getChannelMessages } from "@/services/message.service";
import { mapBackendMessage } from "./message-mapper";

interface UseMessageFetchProps {
  communityId: string;
  channelId: string;
  channels: Channel[];
  userId?: string;

  setMessages: Dispatch<SetStateAction<Record<string, MockMessage[]>>>;
  setIsLoadingMessages: Dispatch<SetStateAction<boolean>>;
  setMessageError: Dispatch<SetStateAction<string | null>>;

  nextCursor: string | null;
  setNextCursor: Dispatch<SetStateAction<string | null>>;

  hasMoreMessages: boolean;
  setHasMoreMessages: Dispatch<SetStateAction<boolean>>;

  setIsLoadingMoreMessages: Dispatch<SetStateAction<boolean>>;
  isLoadingMoreRef: MutableRefObject<boolean>;
  activeChannelRef: MutableRefObject<string>;
}

export function useMessageFetch({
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
}: UseMessageFetchProps) {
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
  }, [
    communityId,
    channelId,
    channels,
    userId,
    setIsLoadingMessages,
    setMessageError,
    setNextCursor,
    setHasMoreMessages,
    setMessages,
  ]);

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
  }, [
    communityId,
    channelId,
    userId,
    nextCursor,
    hasMoreMessages,
    selectedChannel,
    isLoadingMoreRef,
    activeChannelRef,
    setIsLoadingMoreMessages,
    setMessageError,
    setMessages,
    setNextCursor,
    setHasMoreMessages,
  ]);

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
  }, [
    communityId,
    channelId,
    selectedChannel,
    userId,
    setNextCursor,
    setHasMoreMessages,
    setIsLoadingMoreMessages,
    setIsLoadingMessages,
    setMessageError,
    setMessages,
    isLoadingMoreRef,
  ]);

  return {
    refreshMessages,
    loadMoreMessages,
  };
}
