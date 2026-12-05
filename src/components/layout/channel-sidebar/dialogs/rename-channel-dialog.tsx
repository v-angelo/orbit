"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Hash, LoaderCircle, X } from "lucide-react";

interface RenameChannelDialogProps {
  isOpen: boolean;
  channelName: string;
  isRenaming: boolean;
  onClose: () => void;
  onSubmit: (name: string) => void;
}

export default function RenameChannelDialog({
  isOpen,
  channelName,
  isRenaming,
  onClose,
  onSubmit,
}: RenameChannelDialogProps) {
  const [name, setName] = useState(channelName);

  useEffect(() => {
    if (isOpen) {
      setName(channelName);
    }
  }, [isOpen, channelName]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName || trimmedName === channelName) return;

    onSubmit(trimmedName);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rename-channel-title"
        className="w-full max-w-md rounded-xl border border-border bg-surface p-5 shadow-2xl"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 id="rename-channel-title" className="text-lg font-semibold text-foreground">
            Rename Channel
          </h2>

          <button
            type="button"
            onClick={onClose}
            disabled={isRenaming}
            aria-label="Close dialog"
            className="cursor-pointer rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="rename-channel-name"
              className="mb-2 block text-sm font-medium text-foreground"
            >
              Channel Name
            </label>

            <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 focus-within:border-accent">
              <Hash size={17} className="shrink-0 text-muted" />

              <input
                id="rename-channel-name"
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={50}
                autoFocus
                disabled={isRenaming}
                placeholder="Enter channel name"
                className="min-w-0 flex-1 bg-transparent py-2.5 text-sm text-foreground outline-none placeholder:text-muted disabled:opacity-50"
              />
            </div>

            <p className="mt-1.5 text-xs text-muted">
              Channel names can contain up to 50 characters.
            </p>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isRenaming}
              className="cursor-pointer rounded-lg px-4 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isRenaming || !name.trim() || name.trim() === channelName}
              className="flex cursor-pointer items-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isRenaming && <LoaderCircle size={15} className="animate-spin" />}
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
