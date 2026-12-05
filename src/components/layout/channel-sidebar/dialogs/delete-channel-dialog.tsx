"use client";

import { LoaderCircle, Trash2, X } from "lucide-react";

interface DeleteChannelDialogProps {
  isOpen: boolean;
  channelName: string;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function DeleteChannelDialog({
  isOpen,
  channelName,
  isDeleting,
  onClose,
  onConfirm,
}: DeleteChannelDialogProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-channel-title"
        className="w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 id="delete-channel-title" className="text-lg font-semibold text-foreground">
            Delete Channel
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            aria-label="Close dialog"
            className="cursor-pointer rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <div className="mb-6 space-y-3">
          <p className="text-sm leading-relaxed text-muted">
            Are you sure you want to delete{" "}
            <span className="font-semibold text-foreground">#{channelName}</span>?
          </p>

          <div className="rounded-lg border border-danger/20 bg-danger/5 p-3">
            <p className="text-sm leading-relaxed text-danger">
              This action cannot be undone. The channel will be permanently removed from this
              community.
            </p>
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex cursor-pointer items-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? (
              <LoaderCircle size={15} className="animate-spin" />
            ) : (
              <Trash2 size={15} />
            )}
            Delete Channel
          </button>
        </div>
      </div>
    </div>
  );
}
