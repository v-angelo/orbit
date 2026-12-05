"use client";

import { useEffect, useRef, useState } from "react";
import { Hash, Headphones, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

import type { Channel } from "@/services/channel.service";

interface ChannelListProps {
  channels: Channel[];
  selectedChannelId: string | null;
  isLoading: boolean;
  error: string | null;
  canManageChannels: boolean;
  onSelectChannel: (channelId: string) => void;
  onCreateChannel: (type: "text" | "voice") => void;
  onEditChannel: (channel: Channel) => void;
  onDeleteChannel: (channel: Channel) => void;
  onRetry: () => void;
}

export default function ChannelList({
  channels,
  selectedChannelId,
  isLoading,
  error,
  canManageChannels,
  onSelectChannel,
  onCreateChannel,
  onEditChannel,
  onDeleteChannel,
  onRetry,
}: ChannelListProps) {
  const [openMenuChannelId, setOpenMenuChannelId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const textChannels = channels.filter((channel) => channel.type === "text");
  const voiceChannels = channels.filter((channel) => channel.type === "voice");

  useEffect(() => {
    if (!openMenuChannelId) return;

    const handleOutsideClick = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuChannelId(null);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [openMenuChannelId]);

  const renderChannel = (channel: Channel, type: "text" | "voice") => {
    const isActive = selectedChannelId === channel.id;
    const isMenuOpen = openMenuChannelId === channel.id;
    const Icon = type === "text" ? Hash : Headphones;

    return (
      <div key={channel.id} className="group relative">
        <button
          type="button"
          onClick={() => onSelectChannel(channel.id)}
          aria-pressed={isActive}
          className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
            isActive
              ? "bg-accent-soft text-accent"
              : "text-muted hover:bg-surface-hover hover:text-foreground"
          } ${canManageChannels ? "pr-9" : ""}`}
        >
          <Icon size={17} />
          <span className="truncate">{channel.name}</span>
        </button>

        {canManageChannels && (
          <div
            ref={isMenuOpen ? menuRef : null}
            className="absolute top-1/2 right-1.5 z-20 -translate-y-1/2"
          >
            <button
              type="button"
              onClick={() =>
                setOpenMenuChannelId((previous) => (previous === channel.id ? null : channel.id))
              }
              aria-label={`Options for ${channel.name}`}
              aria-expanded={isMenuOpen}
              aria-haspopup="true"
              className={`cursor-pointer rounded p-1 text-muted transition-colors hover:bg-surface-hover hover:text-foreground ${
                isMenuOpen ? "bg-surface-hover opacity-100" : "opacity-0 group-hover:opacity-100"
              }`}
            >
              <MoreHorizontal size={17} />
            </button>

            {isMenuOpen && (
              <div className="absolute top-full right-0 z-30 mt-1 w-40 rounded-lg border border-border bg-surface-elevated p-1.5 shadow-xl">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuChannelId(null);
                    onEditChannel(channel);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
                >
                  <Pencil size={15} />
                  <span>Rename</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenuChannelId(null);
                    onDeleteChannel(channel);
                  }}
                  className="flex w-full cursor-pointer items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-danger transition-colors hover:bg-danger/10"
                >
                  <Trash2 size={15} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  const renderSection = (title: string, type: "text" | "voice", sectionChannels: Channel[]) => (
    <section>
      <div className="mb-2 flex items-center justify-between px-2">
        <h2 className="text-xs font-semibold tracking-wider text-muted">{title}</h2>

        {canManageChannels && (
          <button
            type="button"
            onClick={() => onCreateChannel(type)}
            aria-label={`Create ${type} channel`}
            title={`Create ${type} channel`}
            className="cursor-pointer rounded p-0.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <Plus size={15} />
          </button>
        )}
      </div>

      <div className="space-y-1">
        {sectionChannels.map((channel) => renderChannel(channel, type))}
      </div>
    </section>
  );

  if (isLoading) {
    return <p className="px-2 py-4 text-sm text-muted">Loading channels...</p>;
  }

  if (error) {
    return (
      <div className="space-y-2 px-2 py-4">
        <p className="text-sm text-danger">{error}</p>

        <button
          type="button"
          onClick={onRetry}
          className="text-xs font-medium text-accent hover:underline"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {renderSection("TEXT CHANNELS", "text", textChannels)}
      {renderSection("VOICE CHANNELS", "voice", voiceChannels)}

      {channels.length === 0 && <p className="px-2 text-xs text-muted">No channels available.</p>}
    </div>
  );
}
