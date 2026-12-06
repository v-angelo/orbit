"use client";

import { useEffect, useRef, useState } from "react";
import type { ComponentProps } from "react";

import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";

import { GripVertical, Hash, Headphones, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";

import type { Channel } from "@/services/channel.service";

type DragEndEvent = Parameters<
  NonNullable<ComponentProps<typeof DragDropProvider>["onDragEnd"]>
>[0];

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
  onReorderChannels: (type: "text" | "voice", channelIds: string[]) => Promise<void>;
  onRetry: () => void;
}

interface SortableChannelItemProps {
  channel: Channel;
  index: number;
  type: "text" | "voice";
  selectedChannelId: string | null;
  canManageChannels: boolean;
  onSelectChannel: (channelId: string) => void;
  onEditChannel: (channel: Channel) => void;
  onDeleteChannel: (channel: Channel) => void;
}

function SortableChannelItem({
  channel,
  index,
  type,
  selectedChannelId,
  canManageChannels,
  onSelectChannel,
  onEditChannel,
  onDeleteChannel,
}: SortableChannelItemProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const sortable = useSortable({
    id: channel.id,
    index,
    group: type,
    disabled: !canManageChannels,
  });

  const isActive = selectedChannelId === channel.id;
  const Icon = type === "text" ? Hash : Headphones;

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleOutsideClick = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handleOutsideClick);

    return () => {
      document.removeEventListener("pointerdown", handleOutsideClick);
    };
  }, [isMenuOpen]);

  return (
    <div
      ref={sortable.ref}
      className={`group relative ${sortable.isDragging ? "z-10 opacity-60" : ""}`}
    >
      <button
        type="button"
        onClick={() => onSelectChannel(channel.id)}
        aria-pressed={isActive}
        className={`flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${
          isActive
            ? "bg-accent-soft text-accent"
            : "text-muted hover:bg-surface-hover hover:text-foreground"
        } ${canManageChannels ? "pr-16" : ""}`}
      >
        <Icon size={17} />
        <span className="truncate">{channel.name}</span>
      </button>

      {canManageChannels && (
        <>
          <button
            ref={sortable.handleRef}
            type="button"
            aria-label={`Reorder ${channel.name}`}
            title="Drag to reorder"
            className="absolute top-1/2 right-8 -translate-y-1/2 cursor-grab rounded p-1 text-muted opacity-0 transition-colors group-hover:opacity-100 hover:bg-surface-hover hover:text-foreground active:cursor-grabbing"
          >
            <GripVertical size={15} />
          </button>

          <div ref={menuRef} className="absolute top-1/2 right-1.5 z-20 -translate-y-1/2">
            <button
              type="button"
              onClick={() => setIsMenuOpen((previous) => !previous)}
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
                    setIsMenuOpen(false);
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
                    setIsMenuOpen(false);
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
        </>
      )}
    </div>
  );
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
  onReorderChannels,
  onRetry,
}: ChannelListProps) {
  const [localChannels, setLocalChannels] = useState(channels);

  // Keep local ordering synchronized with refreshed server data.
  useEffect(() => {
    setLocalChannels(channels);
  }, [channels]);

  const textChannels = localChannels.filter((channel) => channel.type === "text");
  const voiceChannels = localChannels.filter((channel) => channel.type === "voice");

  const handleDragEnd = (event: DragEndEvent) => {
    if (event.canceled) return;

    const { source } = event.operation;

    if (!isSortable(source)) return;

    const { initialIndex, index, initialGroup, group } = source;

    // Only allow reordering within the same section.
    if (initialGroup !== group) return;

    if (group !== "text" && group !== "voice") return;

    if (initialIndex === index) return;

    const type = group;

    const sectionChannels = localChannels.filter((channel) => channel.type === type);

    const reorderedSection = [...sectionChannels];
    const [movedChannel] = reorderedSection.splice(initialIndex, 1);

    reorderedSection.splice(index, 0, movedChannel);

    const nextChannels = [
      ...localChannels.filter((channel) => channel.type !== type),
      ...reorderedSection,
    ];

    const channelIds = reorderedSection.map((channel) => channel.id);

    setLocalChannels(nextChannels);

    void onReorderChannels(type, channelIds).catch(() => {
      setLocalChannels(channels);
    });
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
        {sectionChannels.map((channel, index) => (
          <SortableChannelItem
            key={channel.id}
            channel={channel}
            index={index}
            type={type}
            selectedChannelId={selectedChannelId}
            canManageChannels={canManageChannels}
            onSelectChannel={onSelectChannel}
            onEditChannel={onEditChannel}
            onDeleteChannel={onDeleteChannel}
          />
        ))}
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
    <DragDropProvider onDragEnd={handleDragEnd}>
      <div className="space-y-6">
        {renderSection("TEXT CHANNELS", "text", textChannels)}
        {renderSection("VOICE CHANNELS", "voice", voiceChannels)}

        {localChannels.length === 0 && (
          <p className="px-2 text-xs text-muted">No channels available.</p>
        )}
      </div>
    </DragDropProvider>
  );
}
