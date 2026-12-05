"use client";

import { useState } from "react";
import { ChevronDown, Power } from "lucide-react";

type UserStatus = "online" | "idle" | "busy" | "invisible";

interface UserPanelProps {
  avatar?: string;
  displayName: string;
  username?: string;
  isSigningOut: boolean;
  onLogout: () => void;
}

const statusOptions: {
  id: UserStatus;
  label: string;
  color: string;
}[] = [
  { id: "online", label: "Online", color: "bg-success" },
  { id: "idle", label: "Idle", color: "bg-warning" },
  { id: "busy", label: "Don't Disturb", color: "bg-danger" },
  { id: "invisible", label: "Invisible", color: "bg-muted" },
];

export default function UserPanel({
  avatar,
  displayName,
  username,
  isSigningOut,
  onLogout,
}: UserPanelProps) {
  const [status, setStatus] = useState<UserStatus>("online");
  const [isStatusMenuOpen, setIsStatusMenuOpen] = useState(false);
  const [hasAvatarError, setHasAvatarError] = useState(false);

  const currentStatus = statusOptions.find((option) => option.id === status)!;

  return (
    <div className="flex shrink-0 items-center gap-2 border-t border-border p-3">
      {/* Avatar */}
      <div className="relative flex size-15 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-accent-soft text-sm font-semibold text-accent">
        {avatar && !hasAvatarError ? (
          <img
            key={avatar}
            src={avatar}
            alt={`${displayName}'s avatar`}
            className="size-full object-cover"
            onError={() => setHasAvatarError(true)}
          />
        ) : (
          <span className="text-xl">
            {displayName
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((name) => name.charAt(0).toUpperCase())
              .join("") || "U"}
          </span>
        )}
      </div>

      {/* User Information */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
        <p className="truncate text-xs text-muted">@{username ?? "username"}</p>

        {/* Status Selector */}
        <div className="relative mt-1">
          <button
            type="button"
            onClick={() => setIsStatusMenuOpen((current) => !current)}
            aria-expanded={isStatusMenuOpen}
            aria-haspopup="true"
            className="flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-foreground"
          >
            <span className={`size-2 rounded-full ${currentStatus.color}`} />
            <span>{currentStatus.label}</span>

            <ChevronDown
              size={12}
              className={`transition-transform ${isStatusMenuOpen ? "rotate-180" : ""}`}
            />
          </button>

          {isStatusMenuOpen && (
            <div className="absolute bottom-full left-0 z-30 mb-2 w-44 rounded-lg border border-border bg-surface-elevated p-1.5 shadow-xl">
              <p className="px-2.5 py-2 text-[10px] font-semibold tracking-wider text-muted">
                SET YOUR STATUS
              </p>

              {statusOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setStatus(option.id);
                    setIsStatusMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-xs transition-colors ${
                    status === option.id
                      ? "bg-accent-soft text-accent"
                      : "text-muted hover:bg-surface-hover hover:text-foreground"
                  }`}
                >
                  <span className={`size-2.5 rounded-full ${option.color}`} />
                  <span>{option.label}</span>

                  {status === option.id && <span className="ml-auto text-accent">✓</span>}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Logout */}
      <button
        type="button"
        onClick={onLogout}
        disabled={isSigningOut}
        aria-label="Log out"
        title="Log out"
        className="shrink-0 cursor-pointer rounded-md p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Power size={17} />
      </button>
    </div>
  );
}
