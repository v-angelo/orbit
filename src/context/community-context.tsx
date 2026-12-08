"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import type { MockMessage } from "@/constants/mock-data";

import { useAuth } from "@/context/auth-context";

import { getMyCommunities, type Community } from "@/services/community.service";

import { getCommunityChannels, type Channel } from "@/services/channel.service";

import {
  getChannelMessages,
  sendMessage as sendMessageRequest,
  updateMessage as updateMessageRequest,
  deleteMessage as deleteMessageRequest,
  type Message,
} from "@/services/message.service";

type ActiveDrawer = "channels" | "members" | null;

type SearchNavigationDirection = "previous" | "next";

interface SearchNavigationRequest {
  direction: SearchNavigationDirection;
  id: number;
}

interface CommunityContextType {
  communities: Community[];
  selectedCommunityId: string;
  selectedChannelId: string;
  messages: Record<string, MockMessage[]>;
  replyToMessage: MockMessage | null;
  activeDrawer: ActiveDrawer;
  isMemberSidebarOpen: boolean;
  searchQuery: string;
  searchNavigationRequest: SearchNavigationRequest | null;

  isLoadingCommunities: boolean;
  communityError: string | null;

  channels: Channel[];
  isLoadingChannels: boolean;
  channelError: string | null;

  isLoadingMessages: boolean;
  messageError: string | null;

  refreshChannels: (communityId?: string) => Promise<void>;
  refreshMessages: () => Promise<void>;

  requestSearchNavigation: (direction: SearchNavigationDirection) => void;
  setSearchQuery: (query: string) => void;
  refreshCommunities: (preferredCommunityId?: string) => Promise<void>;

  selectCommunity: (communityId: string) => void;
  selectChannel: (channelId: string) => void;

  sendMessage: (content: string) => Promise<void>;
  startReply: (messageId: string) => void;
  cancelReply: () => void;

  openDrawer: (drawer: ActiveDrawer) => void;
  closeDrawer: () => void;
  toggleMemberSidebar: () => void;

  toggleReaction: (messageId: string, emoji: string) => void;
  editMessage: (messageId: string, content: string) => Promise<void>;
  deleteMessage: (messageId: string) => Promise<void>;
}

const CommunityContext = createContext<CommunityContextType | undefined>(undefined);

interface CommunityProviderProps {
  children: ReactNode;
}

// Convert a backend message into the format expected by existing chat components.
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

  const mappedMessage: MockMessage = {
    id: message._id,
    author,
    initials,
    timestamp: new Date(message.createdAt).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    }),
    content: message.content,
    avatar: message.sender._id === currentUserId ? "accent" : "neutral",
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

  return mappedMessage;
}

export function CommunityProvider({ children }: CommunityProviderProps) {
  const { user } = useAuth();

  const [communities, setCommunities] = useState<Community[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState("");

  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState("");

  const [isLoadingChannels, setIsLoadingChannels] = useState(false);
  const [channelError, setChannelError] = useState<string | null>(null);

  const [messages, setMessages] = useState<Record<string, MockMessage[]>>({});

  const [replyToMessage, setReplyToMessage] = useState<MockMessage | null>(null);

  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [messageError, setMessageError] = useState<string | null>(null);

  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);

  const [isMemberSidebarOpen, setIsMemberSidebarOpen] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");

  const [searchNavigationRequest, setSearchNavigationRequest] =
    useState<SearchNavigationRequest | null>(null);

  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);
  const [communityError, setCommunityError] = useState<string | null>(null);

  // Fetch the communities belonging to the current user.
  const refreshCommunities = useCallback(async (preferredCommunityId?: string) => {
    setIsLoadingCommunities(true);
    setCommunityError(null);

    try {
      const fetchedCommunities = await getMyCommunities();

      setCommunities(fetchedCommunities);

      setSelectedCommunityId((currentId) => {
        if (preferredCommunityId) {
          const preferredCommunityExists = fetchedCommunities.some(
            (community) => community.id === preferredCommunityId,
          );

          if (preferredCommunityExists) return preferredCommunityId;
        }

        const currentCommunityExists = fetchedCommunities.some(
          (community) => community.id === currentId,
        );

        if (currentCommunityExists) return currentId;

        return fetchedCommunities[0]?.id ?? "";
      });
    } catch (error) {
      console.error("Fetch communities error:", error);

      setCommunityError(
        error instanceof Error ? error.message : "Unable to load your communities.",
      );
    } finally {
      setIsLoadingCommunities(false);
    }
  }, []);

  // Fetch channels belonging to the selected community.
  const refreshChannels = useCallback(
    async (communityId?: string) => {
      const targetCommunityId = communityId ?? selectedCommunityId;

      if (!targetCommunityId) {
        setChannels([]);
        setSelectedChannelId("");
        return;
      }

      setIsLoadingChannels(true);
      setChannelError(null);

      try {
        const fetchedChannels = await getCommunityChannels(targetCommunityId);

        setChannels(fetchedChannels);

        setSelectedChannelId((currentId) => {
          const currentChannelExists = fetchedChannels.some((channel) => channel.id === currentId);

          if (currentChannelExists) return currentId;

          const firstTextChannel = fetchedChannels.find((channel) => channel.type === "text");

          return firstTextChannel?.id ?? fetchedChannels[0]?.id ?? "";
        });
      } catch (error) {
        console.error("Fetch channels error:", error);

        setChannels([]);
        setSelectedChannelId("");

        setChannelError(error instanceof Error ? error.message : "Unable to load channels.");
      } finally {
        setIsLoadingChannels(false);
      }
    },
    [selectedCommunityId],
  );

  // Fetch messages belonging to the selected channel.
  const refreshMessages = useCallback(async () => {
    if (!selectedCommunityId || !selectedChannelId || !user?.id) {
      return;
    }

    setIsLoadingMessages(true);
    setMessageError(null);

    try {
      const fetchedMessages = await getChannelMessages(selectedCommunityId, selectedChannelId);

      setMessages((previousMessages) => ({
        ...previousMessages,
        [selectedChannelId]: fetchedMessages.map((message) =>
          mapBackendMessage(
            message,
            user.id,
            previousMessages[selectedChannelId]?.find(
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
  }, [selectedCommunityId, selectedChannelId, user?.id]);

  // Load channels whenever the selected community changes.
  useEffect(() => {
    setReplyToMessage(null);
    setSearchQuery("");

    void refreshChannels();
  }, [refreshChannels]);

  // Load messages whenever the selected channel changes.
  useEffect(() => {
    let cancelled = false;

    const loadMessages = async () => {
      if (!selectedCommunityId || !selectedChannelId || !user?.id) {
        return;
      }

      setIsLoadingMessages(true);
      setMessageError(null);

      try {
        const fetchedMessages = await getChannelMessages(selectedCommunityId, selectedChannelId);

        if (cancelled) return;

        setMessages((previousMessages) => ({
          ...previousMessages,
          [selectedChannelId]: fetchedMessages.map((message) =>
            mapBackendMessage(
              message,
              user.id,
              previousMessages[selectedChannelId]?.find(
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
  }, [selectedCommunityId, selectedChannelId, user?.id]);

  useEffect(() => {
    void refreshCommunities();
  }, [refreshCommunities]);

  const openDrawer = (drawer: ActiveDrawer) => {
    setActiveDrawer(drawer);
  };

  const closeDrawer = () => {
    setActiveDrawer(null);
  };

  const toggleMemberSidebar = () => {
    setIsMemberSidebarOpen((previous) => !previous);
  };

  const selectCommunity = (communityId: string) => {
    const community = communities.find((item) => item.id === communityId);

    if (!community) return;

    setSelectedCommunityId(communityId);
    setReplyToMessage(null);
    setSearchQuery("");
    closeDrawer();
  };

  const selectChannel = (channelId: string) => {
    const channelExists = channels.some((channel) => channel.id === channelId);

    if (!channelExists) return;

    setSelectedChannelId(channelId);
    setReplyToMessage(null);
    setSearchQuery("");
    closeDrawer();
  };

  const startReply = (messageId: string) => {
    const message = (messages[selectedChannelId] ?? []).find((item) => item.id === messageId);

    if (!message) return;

    setReplyToMessage(message);
  };

  const cancelReply = () => {
    setReplyToMessage(null);
  };

  // Send a message through the backend.
  const sendMessage = async (content: string) => {
    const trimmedContent = content.trim();

    if (!trimmedContent || !selectedCommunityId || !selectedChannelId) {
      return;
    }

    const targetCommunityId = selectedCommunityId;
    const targetChannelId = selectedChannelId;
    const currentReply = replyToMessage;

    setMessageError(null);

    try {
      const createdMessage = await sendMessageRequest(targetCommunityId, targetChannelId, {
        content: trimmedContent,
        replyTo: currentReply?.id ?? null,
      });

      if (!user?.id) return;

      const mappedMessage = mapBackendMessage(createdMessage, user.id);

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

  // Toggle a local reaction.
  const toggleReaction = (messageId: string, emoji: string) => {
    const targetChannelId = selectedChannelId;

    setMessages((previousMessages) => ({
      ...previousMessages,
      [targetChannelId]: (previousMessages[targetChannelId] ?? []).map((message) => {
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

  // Edit a message through the backend.
  const editMessage = async (messageId: string, content: string) => {
    const trimmedContent = content.trim();

    if (!trimmedContent || !selectedCommunityId || !selectedChannelId) {
      return;
    }

    const targetCommunityId = selectedCommunityId;
    const targetChannelId = selectedChannelId;

    setMessageError(null);

    try {
      const updatedMessage = await updateMessageRequest(
        targetCommunityId,
        targetChannelId,
        messageId,
        { content: trimmedContent },
      );

      if (!user?.id) return;

      setMessages((previousMessages) => {
        const existingMessage = (previousMessages[targetChannelId] ?? []).find(
          (message) => message.id === messageId,
        );

        const mappedMessage = mapBackendMessage(updatedMessage, user.id, existingMessage);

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

  // Delete a message through the backend.
  const deleteMessage = async (messageId: string) => {
    if (!selectedCommunityId || !selectedChannelId) return;

    const targetCommunityId = selectedCommunityId;
    const targetChannelId = selectedChannelId;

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

  const requestSearchNavigation = (direction: SearchNavigationDirection) => {
    setSearchNavigationRequest((previous) => ({
      direction,
      id: (previous?.id ?? 0) + 1,
    }));
  };

  return (
    <CommunityContext.Provider
      value={{
        communities,
        selectedCommunityId,
        selectedChannelId,
        messages,
        replyToMessage,
        activeDrawer,
        isMemberSidebarOpen,
        searchQuery,
        searchNavigationRequest,

        isLoadingCommunities,
        communityError,

        channels,
        isLoadingChannels,
        channelError,

        isLoadingMessages,
        messageError,

        refreshChannels,
        refreshMessages,

        requestSearchNavigation,
        setSearchQuery,
        refreshCommunities,

        selectCommunity,
        selectChannel,

        sendMessage,
        startReply,
        cancelReply,

        toggleReaction,
        openDrawer,
        closeDrawer,
        toggleMemberSidebar,

        editMessage,
        deleteMessage,
      }}
    >
      {children}
    </CommunityContext.Provider>
  );
}

export function useCommunity() {
  const context = useContext(CommunityContext);

  if (!context) {
    throw new Error("useCommunity must be used within a CommunityProvider");
  }

  return context;
}
