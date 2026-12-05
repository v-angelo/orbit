"use client";

import { Trash2, X } from "lucide-react";

interface DeleteCommunityDialogProps {
  isOpen: boolean;
  communityName: string;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteCommunityDialog({
  isOpen,
  communityName,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteCommunityDialogProps) {
  if (!isOpen) return null;

  return (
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
              <span className="font-semibold text-foreground">{communityName}</span>?
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
          >
            <X size={17} />
          </button>
        </div>

        <p className="mb-5 text-xs text-danger">
          This action cannot be undone. All community channels and membership records will also be
          permanently deleted.
        </p>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="cursor-pointer rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex cursor-pointer items-center gap-2 rounded-md bg-danger px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Trash2 size={15} />
            {isDeleting ? "Deleting..." : "Delete Community"}
          </button>
        </div>
      </div>
    </div>
  );
}
