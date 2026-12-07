"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { useAuth } from "@/context/auth-context";
import { useCommunity } from "@/context/community-context";

import { deleteCommunity, leaveCommunity } from "@/services/community.service";
import {
  createChannel,
  updateChannel,
  deleteChannel,
  type Channel,
  reorderChannels,
} from "@/services/channel.service";

import CommunityHeader from "@/components/layout/channel-sidebar/community-header";
import ChannelList from "@/components/layout/channel-sidebar/channel-list";
import UserPanel from "@/components/layout/channel-sidebar/user-panel";

import CreateChannelDialog from "@/components/layout/channel-sidebar/dialogs/create-channel-dialog";
import LeaveCommunityDialog from "@/components/layout/channel-sidebar/dialogs/leave-community-dialog";
import DeleteCommunityDialog from "@/components/layout/channel-sidebar/dialogs/delete-community-dialog";
import RenameChannelDialog from "@/components/layout/channel-sidebar/dialogs/rename-channel-dialog";
import DeleteChannelDialog from "@/components/layout/channel-sidebar/dialogs/delete-channel-dialog";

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

  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
  const [isLeavingCommunity, setIsLeavingCommunity] = useState(false);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeletingCommunity, setIsDeletingCommunity] = useState(false);

  const [isCreateChannelDialogOpen, setIsCreateChannelDialogOpen] = useState(false);
  const [newChannelType, setNewChannelType] = useState<"text" | "voice">("text");
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);

  const [editingChannel, setEditingChannel] = useState<Channel | null>(null);
  const [isRenamingChannel, setIsRenamingChannel] = useState(false);

  const [deletingChannel, setDeletingChannel] = useState<Channel | null>(null);
  const [isDeletingChannel, setIsDeletingChannel] = useState(false);

  const selectedCommunity = communities.find((community) => community.id === selectedCommunityId);

  const canManageChannels = Boolean(
    selectedCommunity?.isOwner ||
    selectedCommunity?.role === "admin" ||
    selectedCommunity?.role === "moderator",
  );

  const handleChannelSelect = (channelId: string) => {
    selectChannel(channelId);

    if (pathname === "/settings") {
      window.dispatchEvent(new Event("orbit:settings-exit"));
    }
  };

  const handleCreateChannel = async (name: string, type: "text" | "voice") => {
    if (!selectedCommunity || !canManageChannels) return;

    setIsCreatingChannel(true);

    try {
      await createChannel(selectedCommunity.id, {
        name,
        type,
      });

      await refreshChannels();

      setIsCreateChannelDialogOpen(false);

      toast.success(`#${name} channel created successfully.`);
    } catch (error) {
      console.error("Create channel error:", error);

      toast.error(
        error instanceof Error ? error.message : "Unable to create channel. Please try again.",
      );
    } finally {
      setIsCreatingChannel(false);
    }
  };

  const handleRenameChannel = async (name: string) => {
    if (!selectedCommunity || !editingChannel || !canManageChannels) return;

    setIsRenamingChannel(true);

    try {
      await updateChannel(selectedCommunity.id, editingChannel.id, {
        name,
      });

      await refreshChannels();

      setEditingChannel(null);

      toast.success(`#${name} channel renamed successfully.`);
    } catch (error) {
      console.error("Rename channel error:", error);

      toast.error(
        error instanceof Error ? error.message : "Unable to rename channel. Please try again.",
      );
    } finally {
      setIsRenamingChannel(false);
    }
  };

  const handleDeleteChannel = async () => {
    if (!selectedCommunity || !deletingChannel || !canManageChannels) return;

    setIsDeletingChannel(true);

    try {
      const channelToDelete = deletingChannel;

      await deleteChannel(selectedCommunity.id, channelToDelete.id);

      // If the deleted channel was selected, select another available channel.
      if (selectedChannelId === channelToDelete.id) {
        const fallbackChannel =
          channels.find(
            (channel) => channel.id !== channelToDelete.id && channel.type === "text",
          ) ?? channels.find((channel) => channel.id !== channelToDelete.id);

        if (fallbackChannel) {
          selectChannel(fallbackChannel.id);
        }
      }

      await refreshChannels();

      setDeletingChannel(null);

      toast.success(`#${channelToDelete.name} channel deleted successfully.`);
    } catch (error) {
      console.error("Delete channel error:", error);

      toast.error(
        error instanceof Error ? error.message : "Unable to delete channel. Please try again.",
      );
    } finally {
      setIsDeletingChannel(false);
    }
  };

  const handleReorderChannels = async (type: "text" | "voice", channelIds: string[]) => {
    if (!selectedCommunity || !canManageChannels) return;

    try {
      await reorderChannels(selectedCommunity.id, {
        type,
        channelIds,
      });

      await refreshChannels();
    } catch (error) {
      console.error("Reorder channels error:", error);

      toast.error(
        error instanceof Error ? error.message : "Unable to reorder channels. Please try again.",
      );

      // Restore the server's current order if saving failed.
      await refreshChannels();

      throw error;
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
      <CommunityHeader
        community={selectedCommunity}
        isLoading={isLoadingCommunities}
        onLeave={() => setIsLeaveDialogOpen(true)}
        onDelete={() => setIsDeleteDialogOpen(true)}
      />

      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        {selectedCommunity ? (
          <ChannelList
            channels={channels}
            selectedChannelId={selectedChannelId}
            isLoading={isLoadingChannels}
            error={channelError}
            canManageChannels={canManageChannels}
            onSelectChannel={handleChannelSelect}
            onCreateChannel={(type) => {
              setNewChannelType(type);
              setIsCreateChannelDialogOpen(true);
            }}
            onEditChannel={setEditingChannel}
            onReorderChannels={handleReorderChannels}
            onDeleteChannel={setDeletingChannel}
            onRetry={() => void refreshChannels()}
          />
        ) : (
          <div className="px-2 py-4 text-sm text-muted">
            {isLoadingCommunities
              ? "Fetching your communities..."
              : "Join or create a community to get started."}
          </div>
        )}
      </div>

      <UserPanel
        avatar={user?.avatar}
        displayName={user?.displayName || user?.username || "User"}
        username={user?.username}
        isSigningOut={isSigningOut}
        onLogout={handleLogout}
      />

      {selectedCommunity && (
        <>
          <CreateChannelDialog
            isOpen={isCreateChannelDialogOpen}
            communityName={selectedCommunity.name}
            initialType={newChannelType}
            isCreating={isCreatingChannel}
            onClose={() => setIsCreateChannelDialogOpen(false)}
            onSubmit={handleCreateChannel}
          />

          <LeaveCommunityDialog
            isOpen={isLeaveDialogOpen}
            communityName={selectedCommunity.name}
            isLeaving={isLeavingCommunity}
            onClose={() => setIsLeaveDialogOpen(false)}
            onConfirm={handleLeaveCommunity}
          />

          <DeleteCommunityDialog
            isOpen={isDeleteDialogOpen}
            communityName={selectedCommunity.name}
            isDeleting={isDeletingCommunity}
            onClose={() => setIsDeleteDialogOpen(false)}
            onConfirm={handleDeleteCommunity}
          />

          <RenameChannelDialog
            isOpen={Boolean(editingChannel)}
            channelName={editingChannel?.name ?? ""}
            isRenaming={isRenamingChannel}
            onClose={() => setEditingChannel(null)}
            onSubmit={handleRenameChannel}
          />

          <DeleteChannelDialog
            isOpen={Boolean(deletingChannel)}
            channelName={deletingChannel?.name ?? ""}
            isDeleting={isDeletingChannel}
            onClose={() => setDeletingChannel(null)}
            onConfirm={handleDeleteChannel}
          />
        </>
      )}
    </aside>
  );
}
