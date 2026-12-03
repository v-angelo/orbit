"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, Hash, Headphones, LogOut, Plus, Power, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/context/auth-context";
import { useCommunity } from "@/context/community-context";

import { deleteCommunity, leaveCommunity } from "@/services/community.service";

type UserStatus = "online" | "idle" | "busy" | "invisible";

const statusOptions: {
  id: UserStatus;
  label: string;
  color: string;
}[] = [
  { id: "online", label: "Online", color: "bg-success" },
  { id: "idle", label: "Idle", color: "bg-warning" },
  { id: "busy", label: "Don't Disturb", color: "bg-danger" },
  { id: "invisible", label: "Invisible", color: "bg-muted" },
];

export default function ChannelSidebar() {
  const router = useRouter();
  const pathname = usePathname();

  const { user, signOut, isSigningOut } = useAuth();

  const {
    communities,
    selectedCommunityId,
    selectedChannelId,
    isLoadingCommunities,
    channels,
    isLoadingChannels,
    channelError,
    refreshChannels,
    selectChannel,
    refreshCommunities,
  } = useCommunity();

  const [status, setStatus] = useState<UserStatus>("online");
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const [hasAvatarError, setHasAvatarError] = useState(false);

  const [isCommunityMenuOpen, setIsCommunityMenuOpen] = useState(false);
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
  const [isLeavingCommunity, setIsLeavingCommunity] = useState(false);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeletingCommunity, setIsDeletingCommunity] = useState(false);

  const selectedCommunity = communities.find((community) => community.id === selectedCommunityId);

  const textChannels = channels.filter((channel) => channel.type === "text");

  const voiceChannels = channels.filter((channel) => channel.type === "voice");

  const currentStatus = statusOptions.find((option) => option.id === status)!;

  const displayName = user?.displayName || user?.username || "User";

  const handleChannelSelect = (channelId: string) => {
    selectChannel(channelId);

    if (pathname === "/settings") {
      window.dispatchEvent(new Event("orbit:settings-exit"));
    }
  };

  const handleLeaveCommunity = async () => {
    if (!selectedCommunity || selectedCommunity.isOwner) return;

    setIsLeavingCommunity(true);

    try {
      const communityName = selectedCommunity.name;

      await leaveCommunity(selectedCommunity.id);
      await refreshCommunities();

      setIsLeaveDialogOpen(false);
      setIsCommunityMenuOpen(false);

      toast.success(`You left ${communityName}.`);
    } catch (error) {
      console.error("Leave community error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to leave this community. Please try again.",
      );
    } finally {
      setIsLeavingCommunity(false);
    }
  };

  const handleDeleteCommunity = async () => {
    if (!selectedCommunity || !selectedCommunity.isOwner) return;

    setIsDeletingCommunity(true);

    try {
      const communityName = selectedCommunity.name;

      await deleteCommunity(selectedCommunity.id);
      await refreshCommunities();

      setIsDeleteDialogOpen(false);
      setIsCommunityMenuOpen(false);

      toast.success(`${communityName} was deleted successfully.`);
    } catch (error) {
      console.error("Delete community error:", error);

      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to delete this community. Please try again.",
      );
    } finally {
      setIsDeletingCommunity(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut();

      toast.success("Logged out successfully.");

      router.replace("/login");
    } catch (error) {
      console.error("Logout error:", error);

      toast.error(error instanceof Error ? error.message : "Unable to log out. Please try again.");
    }
  };

  return (
    <aside className="flex h-full min-h-0 flex-col border-r border-border bg-surface">
      {/* Community Header */}
      <div className="relative flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-semibold text-foreground">
            {isLoadingCommunities
              ? "Loading communities..."
              : (selectedCommunity?.name ?? "No community selected")}
          </span>
        </div>

        {selectedCommunity && (
          <button
            type="button"
            onClick={() => setIsCommunityMenuOpen((previous) => !previous)}
            aria-label="Community options"
            aria-expanded={isCommunityMenuOpen}
            aria-haspopup="true"
            className="shrink-0 cursor-pointer rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <ChevronDown
              size={17}
              className={`transition-transform ${isCommunityMenuOpen ? "rotate-180" : ""}`}
            />
          </button>
        )}

        {/* Community Dropdown */}
        {isCommunityMenuOpen && selectedCommunity && (
          <div className="absolute top-full right-3 left-3 z-40 mt-1 rounded-lg border border-border bg-surface-elevated p-1.5 shadow-xl">
            {selectedCommunity.isOwner ? (
              <button
                type="button"
                onClick={() => {
                  setIsCommunityMenuOpen(false);
                  setIsDeleteDialogOpen(true);
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm text-danger transition-colors hover:bg-danger/10"
              >
                <Trash2 size={16} />
                <span>Delete Community</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsCommunityMenuOpen(false);
                  setIsLeaveDialogOpen(true);
                }}
                className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2.5 text-left text-sm text-danger transition-colors hover:bg-danger/10"
              >
                <LogOut size={16} />
                <span>Leave Community</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Channels */}
      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-3">
        {selectedCommunity ? (
          isLoadingChannels ? (
            <p className="px-2 py-4 text-sm text-muted">Loading channels...</p>
          ) : channelError ? (
            <div className="space-y-2 px-2 py-4">
              <p className="text-sm text-danger">{channelError}</p>

              <button
                type="button"
                onClick={() => void refreshChannels()}
                className="text-xs font-medium text-accent hover:underline"
              >
                Try again
              </button>
            </div>
          ) : (
            <>
              {/* Text Channels */}
              <section>
                <div className="mb-2 flex items-center justify-between px-2">
                  <h2 className="text-xs font-semibold tracking-wider text-muted">TEXT CHANNELS</h2>

                  <Plus size={15} className="cursor-pointer text-muted" />
                </div>

                <div className="space-y-1">
                  {textChannels.map((channel) => {
                    const isActive = selectedChannelId === channel.id;

                    return (
                      <button
                        key={channel.id}
                        type="button"
                        onClick={() => handleChannelSelect(channel.id)}
                        aria-pressed={isActive}
                        className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                          isActive
                            ? "bg-accent-soft text-accent"
                            : "text-muted hover:bg-surface-hover hover:text-foreground"
                        }`}
                      >
                        <Hash size={17} />
                        <span className="truncate">{channel.name}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Voice Channels */}
              <section>
                <div className="mb-2 flex items-center justify-between px-2">
                  <h2 className="text-xs font-semibold tracking-wider text-muted">
                    VOICE CHANNELS
                  </h2>

                  <Plus size={15} className="cursor-pointer text-muted" />
                </div>

                <div className="space-y-1">
                  {voiceChannels.map((channel) => (
                    <button
                      key={channel.id}
                      type="button"
                      onClick={() => handleChannelSelect(channel.id)}
                      aria-pressed={selectedChannelId === channel.id}
                      className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
                        selectedChannelId === channel.id
                          ? "bg-accent-soft text-accent"
                          : "text-muted hover:bg-surface-hover hover:text-foreground"
                      }`}
                    >
                      <Headphones size={17} />
                      <span className="truncate">{channel.name}</span>
                    </button>
                  ))}
                </div>
              </section>

              {channels.length === 0 && (
                <p className="px-2 text-xs text-muted">No channels available.</p>
              )}
            </>
          )
        ) : (
          <div className="px-2 py-4 text-sm text-muted">
            {isLoadingCommunities
              ? "Fetching your communities..."
              : "Join or create a community to get started."}
          </div>
        )}
      </div>

      {/* Current User */}
      <div className="flex shrink-0 items-center gap-2 border-t border-border p-3">
        {/* Avatar */}
        <div className="relative flex size-15 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-accent-soft text-sm font-semibold text-accent">
          {user?.avatar && !hasAvatarError ? (
            <img
              key={user.avatar}
              src={user.avatar}
              alt={`${displayName}'s avatar`}
              className="size-full object-cover"
              onError={() => setHasAvatarError(true)}
            />
          ) : (
            <span className="text-xl">
              {user?.displayName
                ?.trim()
                .split(/\s+/)
                .slice(0, 2)
                .map((name) => name.charAt(0).toUpperCase())
                .join("") ?? "U"}
            </span>
          )}
        </div>

        {/* User Information */}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>

          <p className="truncate text-xs text-muted">@{user?.username ?? "username"}</p>

          {/* Status Selector */}
          <div className="relative mt-1">
            <button
              type="button"
              onClick={() => setIsStatusMenuOpen((current) => !current)}
              aria-expanded={isStatusMenuOpen}
              aria-haspopup="true"
              className="flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-foreground"
            >
              <span className={`size-2 rounded-full ${currentStatus.color}`} />
              <span>{currentStatus.label}</span>

              <ChevronDown
                size={12}
                className={`transition-transform ${isStatusMenuOpen ? "rotate-180" : ""}`}
              />
            </button>

            {isStatusMenuOpen && (
              <div className="absolute bottom-full left-0 z-30 mb-2 w-44 rounded-lg border border-border bg-surface-elevated p-1.5 shadow-xl">
                <p className="px-2.5 py-2 text-[10px] font-semibold tracking-wider text-muted">
                  SET YOUR STATUS
                </p>

                {statusOptions.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      setStatus(option.id);
                      setIsStatusMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                      status === option.id
                        ? "bg-accent-soft text-accent"
                        : "text-muted hover:bg-surface-hover hover:text-foreground"
                    }`}
                  >
                    <span className={`size-2.5 rounded-full ${option.color}`} />
                    <span>{option.label}</span>

                    {status === option.id && <span className="ml-auto text-accent">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Logout */}
        <button
          type="button"
          onClick={handleLogout}
          disabled={isSigningOut}
          aria-label="Log out"
          title="Log out"
          className="shrink-0 cursor-pointer rounded-md p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Power size={17} />
        </button>
      </div>

      {/* Leave Community Confirmation */}
      {isLeaveDialogOpen && selectedCommunity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="leave-community-title"
            className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 id="leave-community-title" className="text-lg font-semibold text-foreground">
                  Leave Community?
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Are you sure you want to leave{" "}
                  <span className="font-semibold text-foreground">{selectedCommunity.name}</span>?
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsLeaveDialogOpen(false)}
                disabled={isLeavingCommunity}
                aria-label="Close dialog"
                className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
              >
                <X size={17} />
              </button>
            </div>

            <p className="mb-5 text-xs text-muted">
              You will need to join the community again if you want to participate in it later.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsLeaveDialogOpen(false)}
                disabled={isLeavingCommunity}
                className="cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleLeaveCommunity}
                disabled={isLeavingCommunity}
                className="flex cursor-pointer items-center gap-2 rounded-md bg-danger px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLeavingCommunity ? "Leaving..." : "Leave Community"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Community Confirmation */}
      {isDeleteDialogOpen && selectedCommunity && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-community-title"
            className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 id="delete-community-title" className="text-lg font-semibold text-foreground">
                  Delete Community?
                </h2>

                <p className="mt-1 text-sm text-muted">
                  Are you sure you want to permanently delete{" "}
                  <span className="font-semibold text-foreground">{selectedCommunity.name}</span>?
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsDeleteDialogOpen(false)}
                disabled={isDeletingCommunity}
                aria-label="Close dialog"
                className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
              >
                <X size={17} />
              </button>
            </div>

            <p className="mb-5 text-xs text-danger">
              This action cannot be undone. All community channels and membership records will also
              be permanently deleted.
            </p>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsDeleteDialogOpen(false)}
                disabled={isDeletingCommunity}
                className="cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={handleDeleteCommunity}
                disabled={isDeletingCommunity}
                className="flex cursor-pointer items-center gap-2 rounded-md bg-danger px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 size={15} />
                {isDeletingCommunity ? "Deleting..." : "Delete Community"}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
