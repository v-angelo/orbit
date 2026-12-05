"use client";

import { X } from "lucide-react";

interface LeaveCommunityDialogProps {
  isOpen: boolean;
  communityName: string;
  isLeaving: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function LeaveCommunityDialog({
  isOpen,
  communityName,
  isLeaving,
  onClose,
  onConfirm,
}: LeaveCommunityDialogProps) {
  if (!isOpen) return null;

  return (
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
              <span className="font-semibold text-foreground">{communityName}</span>?
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isLeaving}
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
            onClick={onClose}
            disabled={isLeaving}
            className="cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isLeaving}
            className="flex cursor-pointer items-center gap-2 rounded-md bg-danger px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isLeaving ? "Leaving..." : "Leave Community"}
          </button>
        </div>
      </div>
    </div>
  );
}
