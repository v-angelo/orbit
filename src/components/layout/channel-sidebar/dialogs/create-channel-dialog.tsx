"use client";

import { useEffect, useState, type SubmitEvent } from "react";
import { Hash, Headphones, X } from "lucide-react";

interface CreateChannelDialogProps {
  isOpen: boolean;
  communityName: string;
  isCreating: boolean;
  initialType: "text" | "voice";
  onClose: () => void;
  onSubmit: (name: string, type: "text" | "voice") => void;
}

export default function CreateChannelDialog({
  isOpen,
  communityName,
  isCreating,
  initialType,
  onClose,
  onSubmit,
}: CreateChannelDialogProps) {
  const [channelName, setChannelName] = useState("");
  const [channelType, setChannelType] = useState<"text" | "voice">("text");

  useEffect(() => {
    if (isOpen) {
      setChannelName("");
      setChannelType(initialType);
    }
  }, [isOpen, initialType]);

  if (!isOpen) return null;

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedName = channelName.trim();

    if (!trimmedName) return;

    onSubmit(trimmedName, channelType);
  };

  const handleClose = () => {
    if (isCreating) return;

    setChannelName("");
    setChannelType("text");
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4"
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="create-channel-title"
        className="w-full max-w-sm rounded-xl border border-border bg-surface p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between">
          <div>
            <h2 id="create-channel-title" className="text-lg font-semibold text-foreground">
              Create Channel
            </h2>

            <p className="mt-1 text-sm text-muted">Add a new channel to {communityName}.</p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={isCreating}
            aria-label="Close dialog"
            className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
          >
            <X size={17} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="channel-name" className="mb-2 block text-xs font-semibold text-muted">
              CHANNEL NAME
            </label>

            <input
              id="channel-name"
              type="text"
              value={channelName}
              onChange={(event) => setChannelName(event.target.value)}
              placeholder="e.g. announcements"
              maxLength={50}
              autoFocus
              required
              disabled={isCreating}
              className="w-full rounded-md border border-border bg-background px-3 py-2.5 text-sm text-foreground transition-colors outline-none placeholder:text-muted focus:border-accent disabled:opacity-50"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold text-muted">CHANNEL TYPE</label>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setChannelType("text")}
                disabled={isCreating}
                className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm transition-colors ${
                  channelType === "text"
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted hover:bg-surface-hover"
                }`}
              >
                <Hash size={16} />
                Text
              </button>

              <button
                type="button"
                onClick={() => setChannelType("voice")}
                disabled={isCreating}
                className={`flex items-center justify-center gap-2 rounded-md border px-3 py-2.5 text-sm transition-colors ${
                  channelType === "voice"
                    ? "border-accent bg-accent-soft text-accent"
                    : "border-border text-muted hover:bg-surface-hover"
                }`}
              >
                <Headphones size={16} />
                Voice
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleClose}
              disabled={isCreating}
              className="rounded-md px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={isCreating || !channelName.trim()}
              className="rounded-md bg-accent px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-accent/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isCreating ? "Creating..." : "Create Channel"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
