"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { mockMessages } from "@/constants/mock-data";
import type { MockMessage } from "@/constants/mock-data";

import { getMyCommunities, type Community } from "@/services/community.service";
import { getCommunityChannels, type Channel } from "@/services/channel.service";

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
  refreshChannels: (communityId?: string) => Promise<void>;
  requestSearchNavigation: (direction: SearchNavigationDirection) => void;
  setSearchQuery: (query: string) => void;
  refreshCommunities: (preferredCommunityId?: string) => Promise<void>;
  selectCommunity: (communityId: string) => void;
  selectChannel: (channelId: string) => void;
  sendMessage: (content: string) => void;
  startReply: (messageId: string) => void;
  cancelReply: () => void;
  openDrawer: (drawer: ActiveDrawer) => void;
  closeDrawer: () => void;
  toggleMemberSidebar: () => void;
  toggleReaction: (messageId: string, emoji: string) => void;
  editMessage: (messageId: string, content: string) => void;
  deleteMessage: (messageId: string) => void;
}

const CommunityContext = createContext<CommunityContextType | undefined>(undefined);

interface CommunityProviderProps {
  children: ReactNode;
}

export function CommunityProvider({ children }: CommunityProviderProps) {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState("");

  const [channels, setChannels] = useState<Channel[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState("");

  const [isLoadingChannels, setIsLoadingChannels] = useState(false);
  const [channelError, setChannelError] = useState<string | null>(null);

  const [messages, setMessages] = useState<Record<string, MockMessage[]>>(mockMessages);
  const [replyToMessage, setReplyToMessage] = useState<MockMessage | null>(null);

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
        // Prefer the requested community if it exists in the refreshed list.
        if (preferredCommunityId) {
          const preferredCommunityExists = fetchedCommunities.some(
            (community) => community.id === preferredCommunityId,
          );

          if (preferredCommunityExists) return preferredCommunityId;
        }

        // Otherwise, preserve the current selection if it still exists.
        const currentCommunityExists = fetchedCommunities.some(
          (community) => community.id === currentId,
        );

        if (currentCommunityExists) return currentId;

        // Fall back to the first available community.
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

  // Refresh Channels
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

        setMessages((previousMessages) => {
          const updatedMessages = { ...previousMessages };

          fetchedChannels.forEach((channel) => {
            if (!updatedMessages[channel.id] && mockMessages[channel.name]) {
              updatedMessages[channel.id] = mockMessages[channel.name];
            }
          });

          return updatedMessages;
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

  useEffect(() => {
    setReplyToMessage(null);
    setSearchQuery("");

    void refreshChannels();
  }, [refreshChannels]);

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

  const sendMessage = (content: string) => {
    const trimmedContent = content.trim();

    if (!trimmedContent) return;

    const newMessage: MockMessage = {
      id: crypto.randomUUID(),
      author: "You",
      initials: "Y",
      timestamp: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      content: trimmedContent,
      avatar: "accent",
      reactions: [],
      isOwn: true,
      ...(replyToMessage && {
        replyTo: {
          messageId: replyToMessage.id,
          author: replyToMessage.author,
          content: replyToMessage.content,
        },
      }),
    };

    setMessages((previousMessages) => ({
      ...previousMessages,
      [selectedChannelId]: [...(previousMessages[selectedChannelId] ?? []), newMessage],
    }));

    setReplyToMessage(null);
  };

  const toggleReaction = (messageId: string, emoji: string) => {
    setMessages((previousMessages) => ({
      ...previousMessages,
      [selectedChannelId]: (previousMessages[selectedChannelId] ?? []).map((message) => {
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

  const editMessage = (messageId: string, content: string) => {
    const trimmedContent = content.trim();

    if (!trimmedContent) return;

    setMessages((previousMessages) => ({
      ...previousMessages,
      [selectedChannelId]: (previousMessages[selectedChannelId] ?? []).map((message) =>
        message.id === messageId && message.isOwn
          ? {
              ...message,
              content: trimmedContent,
              isEdited: true,
              editedAt: new Date().toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }),
            }
          : message,
      ),
    }));
  };

  const deleteMessage = (messageId: string) => {
    setMessages((previousMessages) => ({
      ...previousMessages,
      [selectedChannelId]: (previousMessages[selectedChannelId] ?? []).filter(
        (message) => message.id !== messageId || !message.isOwn,
      ),
    }));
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
        refreshChannels,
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
