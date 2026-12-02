"use client";

import { useState } from "react";
import {
  Compass,
  Plus,
  Settings,
  Gamepad2,
  Code2,
  Palette,
  Music,
  BookOpen,
  Users,
  type LucideIcon,
} from "lucide-react";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";

import { useCommunity } from "@/context/community-context";
import CreateCommunityModal from "@/components/community/create-community-modal";

const communityIcons: Record<string, LucideIcon> = {
  "gamepad-2": Gamepad2,
  "code-2": Code2,
  palette: Palette,
  music: Music,
  "book-open": BookOpen,
  users: Users,
};

export default function ServerSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const { communities, selectedCommunityId, selectCommunity, isLoadingCommunities } =
    useCommunity();

  const isDiscoverPage = pathname === "/discover";
  const isSettingsPage = pathname === "/settings";

  const handleCommunitySelect = (communityId: string) => {
    selectCommunity(communityId);

    if (pathname === "/settings") {
      window.dispatchEvent(new Event("orbit:settings-exit"));
    }

    if (pathname === "/discover") {
      window.dispatchEvent(new Event("orbit:discover-exit"));
    }
  };

  return (
    <>
      <aside className="flex h-dvh flex-col items-center gap-4 overflow-y-auto border-r border-border bg-surface py-4">
        {/* Discover */}
        <Link
          href="/discover"
          title="Discover communities"
          aria-label="Discover communities"
          aria-current={isDiscoverPage ? "page" : undefined}
          className={`relative flex size-11 items-center justify-center rounded-2xl transition-all duration-200 ${
            isDiscoverPage
              ? "rounded-xl bg-accent-soft text-accent"
              : "text-muted hover:rounded-xl hover:bg-surface-hover hover:text-foreground"
          }`}
        >
          <Compass size={25} />

          {isDiscoverPage && (
            <span className="absolute -left-4.5 h-6 w-1 rounded-r-full bg-accent" />
          )}
        </Link>

        <div className="h-px w-8 bg-border" />

        {/* Communities */}
        {communities.map((community) => {
          const Icon = communityIcons[community.icon] ?? Users;
          const isActive = selectedCommunityId === community.id && !isDiscoverPage;

          return (
            <button
              key={community.id}
              type="button"
              title={community.name}
              onClick={() => handleCommunitySelect(community.id)}
              aria-pressed={isActive}
              className={`relative flex size-11 items-center justify-center rounded-2xl transition-all duration-200 ${
                isActive ? "rounded-xl bg-accent-soft" : "hover:rounded-xl hover:bg-surface-hover"
              }`}
              style={{ color: community.color }}
            >
              {isActive && <span className="absolute -left-4.5 h-6 w-1 rounded-r-full bg-accent" />}

              <Icon size={22} />
            </button>
          );
        })}

        {/* Loading / Empty State */}
        {isLoadingCommunities && (
          <div
            title="Loading communities"
            className="size-8 animate-pulse rounded-xl bg-surface-hover"
          />
        )}

        {!isLoadingCommunities && communities.length === 0 && (
          <span
            title="No communities yet"
            className="flex size-11 items-center justify-center rounded-2xl text-muted"
          >
            <Users size={21} />
          </span>
        )}

        {/* Add Community */}
        <button
          type="button"
          title="Create a community"
          aria-label="Create a community"
          onClick={() => setIsCreateModalOpen(true)}
          className="flex size-11 items-center justify-center rounded-2xl text-success transition-colors hover:bg-surface-hover"
        >
          <Plus size={23} />
        </button>

        {/* Settings */}
        <Link
          href="/settings"
          aria-label="Account Settings"
          title="Settings"
          aria-current={isSettingsPage ? "page" : undefined}
          className={`mt-auto flex size-11 items-center justify-center rounded-2xl transition-colors ${
            isSettingsPage
              ? "bg-accent-soft text-accent"
              : "text-muted hover:bg-surface-hover hover:text-foreground"
          }`}
        >
          <Settings size={21} />
        </Link>
      </aside>

      {/* Create Community Modal */}
      <CreateCommunityModal
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
      />
    </>
  );
}
