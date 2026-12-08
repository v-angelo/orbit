"use client";

import { useCallback, useRef, useState } from "react";

import { getCommunityChannels, type Channel } from "@/services/channel.service";

interface UseChannelDataProps {
  selectedCommunityId: string;
}

export function useChannelData({ selectedCommunityId }: UseChannelDataProps) {
  const [allChannels, setAllChannels] = useState<Channel[]>([]);
  const [channelsCommunityId, setChannelsCommunityId] = useState("");

  const [selectedChannelId, setSelectedChannelId] = useState("");

  const [isLoadingChannels, setIsLoadingChannels] = useState(false);
  const [channelError, setChannelError] = useState<string | null>(null);

  // Prevent older requests from overwriting newer results.
  const requestIdRef = useRef(0);

  const refreshChannels = useCallback(
    async (communityId?: string) => {
      const targetCommunityId = communityId ?? selectedCommunityId;
      const requestId = ++requestIdRef.current;

      if (!targetCommunityId) {
        setAllChannels([]);
        setChannelsCommunityId("");
        setSelectedChannelId("");
        setIsLoadingChannels(false);
        setChannelError(null);
        return;
      }

      setIsLoadingChannels(true);
      setChannelError(null);

      try {
        const fetchedChannels = await getCommunityChannels(targetCommunityId);

        // Ignore outdated requests.
        if (requestId !== requestIdRef.current) return;

        setAllChannels(fetchedChannels);
        setChannelsCommunityId(targetCommunityId);

        setSelectedChannelId((currentId) => {
          const currentChannelExists = fetchedChannels.some((channel) => channel.id === currentId);

          if (currentChannelExists) return currentId;

          const firstTextChannel = fetchedChannels.find((channel) => channel.type === "text");

          return firstTextChannel?.id ?? fetchedChannels[0]?.id ?? "";
        });
      } catch (error) {
        if (requestId !== requestIdRef.current) return;

        console.error("Fetch channels error:", error);

        setAllChannels([]);
        setChannelsCommunityId("");
        setSelectedChannelId("");

        setChannelError(error instanceof Error ? error.message : "Unable to load channels.");
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoadingChannels(false);
        }
      }
    },
    [selectedCommunityId],
  );

  // Never expose channels belonging to a different community.
  const channels = channelsCommunityId === selectedCommunityId ? allChannels : [];

  return {
    channels,
    selectedChannelId,
    setSelectedChannelId,
    isLoadingChannels,
    channelError,
    refreshChannels,
  };
}
