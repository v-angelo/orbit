"use client";

import { Hash } from "lucide-react";

interface MessageEmptyStateProps {
  isSearchResult: boolean;
  searchQuery?: string;
}

export default function MessageEmptyState({
  isSearchResult,
  searchQuery = "",
}: MessageEmptyStateProps) {
  if (isSearchResult) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-surface-hover text-muted">
          <Hash size={26} />
        </div>

        <h2 className="mt-3 text-lg font-semibold text-foreground">No messages found</h2>

        <p className="mt-2 max-w-sm text-sm text-muted">
          No messages match "{searchQuery.trim()}" in this channel. Try another search term.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center py-8 text-center">
      <div className="flex size-14 items-center justify-center rounded-full bg-accent-soft text-accent">
        <Hash size={26} />
      </div>

      <h2 className="text-lg font-semibold text-foreground">
        Welcome to the beginning of this channel!
      </h2>

      <p className="mt-2 max-w-sm text-sm text-muted">
        This is the start of the conversation. Send a message to get things going.
      </p>
    </div>
  );
}
