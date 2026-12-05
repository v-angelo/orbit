"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Trash2 } from "lucide-react";

import type { Community } from "@/services/community.service";

interface CommunityHeaderProps {
  community?: Community;
  isLoading: boolean;
  onLeave: () => void;
  onDelete: () => void;
}

export default function CommunityHeader({
  community,
  isLoading,
  onLeave,
  onDelete,
}: CommunityHeaderProps) {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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
    <div className="relative flex h-16 shrink-0 items-center justify-between border-b border-border px-4">
      <div className="flex min-w-0 items-center gap-2">
        <span className="truncate font-semibold text-foreground">
          {isLoading ? "Loading communities..." : (community?.name ?? "No community selected")}
        </span>
      </div>

      {community && (
        <button
          type="button"
          onClick={() => setIsMenuOpen((previous) => !previous)}
          aria-label="Community options"
          aria-expanded={isMenuOpen}
          aria-haspopup="true"
          className="shrink-0 cursor-pointer rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground"
        >
          <ChevronDown
            size={17}
            className={`transition-transform ${isMenuOpen ? "rotate-180" : ""}`}
          />
        </button>
      )}

      {isMenuOpen && community && (
        <div
          ref={menuRef}
          className="absolute top-full right-3 left-3 z-40 mt-1 rounded-lg border border-border bg-surface-elevated p-1.5 shadow-xl"
        >
          {community.isOwner ? (
            <button
              type="button"
              onClick={() => {
                setIsMenuOpen(false);
                onDelete();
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
                setIsMenuOpen(false);
                onLeave();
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
  );
}
