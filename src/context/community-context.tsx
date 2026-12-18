"use client";

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import type { MockMessage } from "@/constants/mock-data";

import { useAuth } from "@/context/auth-context";

import type { Channel } from "@/services/channel.service";
import type { Community } from "@/services/community.service";

import { useCommunityData } from "@/hooks/use-community-data";
import { useChannelData } from "@/hooks/use-channel-data";
import { useMessageData } from "@/hooks/use-message-data";
import { useSocket } from "@/context/socket-context";
import { useTypingIndicators } from "@/hooks/use-typing-indicators";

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
  isLoadingMoreMessages: boolean;
  hasMoreMessages: boolean;
  messageError: string | null;

  typingUsers: {
    id: string;
    username: string;
    displayName: string;
  }[];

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
  loadMoreMessages: () => Promise<void>;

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

export function CommunityProvider({ children }: CommunityProviderProps) {
  const { user } = useAuth();

  const { socket, isConnected } = useSocket();

  // Community state and operations.
  const {
    communities,
    selectedCommunityId,
    setSelectedCommunityId,
    isLoadingCommunities,
    communityError,
    refreshCommunities,
  } = useCommunityData();

  // Channel state and operations.
  const {
    channels,
    selectedChannelId,
    setSelectedChannelId,
    isLoadingChannels,
    channelError,
    refreshChannels,
  } = useChannelData({ selectedCommunityId });

  // Message state and operations.
  const {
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
  } = useMessageData({
    communityId: selectedCommunityId,
    channelId: selectedChannelId,
    channels,
    userId: user?.id,
    socket,
  });

  const typingUsers = useTypingIndicators({
    socket,
    isConnected,
    communityId: selectedCommunityId,
    channelId: selectedChannelId,
    userId: user?.id,
  });

  // UI state.
  const [activeDrawer, setActiveDrawer] = useState<ActiveDrawer>(null);
  const [isMemberSidebarOpen, setIsMemberSidebarOpen] = useState(true);

  const [searchQuery, setSearchQuery] = useState("");

  const [searchNavigationRequest, setSearchNavigationRequest] =
    useState<SearchNavigationRequest | null>(null);

  // Load channels whenever the selected community changes.
  useEffect(() => {
    cancelReply();
    setSearchQuery("");

    void refreshChannels();
  }, [refreshChannels, cancelReply]);

  const openDrawer = (drawer: ActiveDrawer) => {
    setActiveDrawer(drawer);
  };

  const closeDrawer = () => {
    setActiveDrawer(null);
  };

  // Join the selected text channel whenever the socket or channel changes.
  useEffect(() => {
    if (!socket || !isConnected || !selectedCommunityId || !selectedChannelId) {
      return;
    }

    const selectedTextChannel = channels.some(
      (channel) => channel.id === selectedChannelId && channel.type === "text",
    );

    if (!selectedTextChannel) {
      return;
    }

    socket.emit(
      "channel:join",
      {
        communityId: selectedCommunityId,
        channelId: selectedChannelId,
      },
      (response: { success: boolean; message: string; room?: string }) => {
        if (response.success) {
          console.log("Joined Socket.IO channel:", response.room);
        } else {
          console.error("Unable to join Socket.IO channel:", response.message);
        }
      },
    );
  }, [socket, isConnected, selectedCommunityId, selectedChannelId, channels]);

  const toggleMemberSidebar = () => {
    setIsMemberSidebarOpen((previous) => !previous);
  };

  const selectCommunity = (communityId: string) => {
    const communityExists = communities.some((community) => community.id === communityId);

    if (!communityExists) return;

    setSelectedCommunityId(communityId);
    cancelReply();
    setSearchQuery("");
    closeDrawer();
  };

  const selectChannel = (channelId: string) => {
    const channelExists = channels.some((channel) => channel.id === channelId);

    if (!channelExists) return;

    setSelectedChannelId(channelId);
    cancelReply();
    setSearchQuery("");
    closeDrawer();
  };

  const requestSearchNavigation = useCallback((direction: SearchNavigationDirection) => {
    setSearchNavigationRequest((previous) => ({
      direction,
      id: (previous?.id ?? 0) + 1,
    }));
  }, []);

  const value: CommunityContextType = {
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
    isLoadingMoreMessages,
    hasMoreMessages,
    messageError,

    typingUsers,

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
    loadMoreMessages,

    openDrawer,
    closeDrawer,
    toggleMemberSidebar,

    toggleReaction,
    editMessage,
    deleteMessage,
  };

  return <CommunityContext.Provider value={value}>{children}</CommunityContext.Provider>;
}

export function useCommunity() {
  const context = useContext(CommunityContext);

  if (!context) {
    throw new Error("useCommunity must be used within a CommunityProvider");
  }

  return context;
}
