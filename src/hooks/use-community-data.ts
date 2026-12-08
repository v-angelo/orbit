"use client";

import { useCallback, useEffect, useState } from "react";

import { getMyCommunities, type Community } from "@/services/community.service";

export function useCommunityData() {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [selectedCommunityId, setSelectedCommunityId] = useState("");

  const [isLoadingCommunities, setIsLoadingCommunities] = useState(true);
  const [communityError, setCommunityError] = useState<string | null>(null);

  const refreshCommunities = useCallback(async (preferredCommunityId?: string) => {
    setIsLoadingCommunities(true);
    setCommunityError(null);

    try {
      const fetchedCommunities = await getMyCommunities();

      setCommunities(fetchedCommunities);

      setSelectedCommunityId((currentId) => {
        if (
          preferredCommunityId &&
          fetchedCommunities.some((community) => community.id === preferredCommunityId)
        ) {
          return preferredCommunityId;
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

  useEffect(() => {
    void refreshCommunities();
  }, [refreshCommunities]);

  return {
    communities,
    selectedCommunityId,
    setSelectedCommunityId,
    isLoadingCommunities,
    communityError,
    refreshCommunities,
  };
}
