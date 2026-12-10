"use client";

import { ChevronDown, ChevronUp } from "lucide-react";

interface MessageSearchNavigationProps {
  resultCount: number;
  activeResultIndex: number | null;
  onNavigate: (direction: "previous" | "next") => void;
}

export default function MessageSearchNavigation({
  resultCount,
  activeResultIndex,
  onNavigate,
}: MessageSearchNavigationProps) {
  return (
    <div className="flex items-center justify-between gap-3 pt-3">
      <span className="text-xs text-muted">
        {resultCount} {resultCount === 1 ? "message" : "messages"} found
      </span>

      <div className="flex items-center gap-2">
        <span className="text-xs text-muted tabular-nums">
          {activeResultIndex === null ? "—" : activeResultIndex + 1} / {resultCount}
        </span>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onNavigate("previous")}
            aria-label="Previous search result"
            title="Previous result"
            className="flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <ChevronUp size={16} />
          </button>

          <button
            type="button"
            onClick={() => onNavigate("next")}
            aria-label="Next search result"
            title="Next result"
            className="flex size-7 items-center justify-center rounded-md text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
          >
            <ChevronDown size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
