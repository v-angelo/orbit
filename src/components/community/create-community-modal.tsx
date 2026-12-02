"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  BookOpen,
  Check,
  Code2,
  Gamepad2,
  LoaderCircle,
  Music,
  Palette,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { toast } from "sonner";

import { useCommunity } from "@/context/community-context";
import { createCommunity, type CreateCommunityInput } from "@/services/community.service";

interface CreateCommunityModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const communityIconOptions: { value: string; icon: LucideIcon; label: string }[] = [
  { value: "users", icon: Users, label: "Community" },
  { value: "gamepad-2", icon: Gamepad2, label: "Gaming" },
  { value: "code-2", icon: Code2, label: "Development" },
  { value: "palette", icon: Palette, label: "Art" },
  { value: "music", icon: Music, label: "Music" },
  { value: "book-open", icon: BookOpen, label: "Reading" },
];

const communityColors = [
  "#a78bfa",
  "#60a5fa",
  "#34d399",
  "#f472b6",
  "#fbbf24",
  "#fb7185",
  "#2dd4bf",
  "#a3a3a3",
];

export default function CreateCommunityModal({ isOpen, onClose }: CreateCommunityModalProps) {
  const { refreshCommunities } = useCommunity();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [icon, setIcon] = useState("users");
  const [color, setColor] = useState("#a78bfa");
  const [visibility, setVisibility] = useState<"public" | "private">("public");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setIcon("users");
    setColor("#a78bfa");
    setVisibility("public");
  };

  const handleClose = () => {
    if (isSubmitting) return;

    resetForm();
    onClose();
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const input: CreateCommunityInput = {
      name: name.trim(),
      description: description.trim(),
      icon,
      color,
      visibility,
    };

    if (input.name.length < 2) {
      toast.error("Community name must be at least 2 characters");
      return;
    }

    setIsSubmitting(true);

    try {
      const community = await createCommunity(input);

      await refreshCommunities(community.id);

      toast.success("Community created successfully!");
      resetForm();
      onClose();
    } catch (error) {
      console.error("Create community error:", error);

      toast.error(error instanceof Error ? error.message : "Unable to create community");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.button
            type="button"
            aria-label="Close modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            disabled={isSubmitting}
            className="absolute inset-0 cursor-default bg-black/60 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-community-title"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-start justify-between border-b border-border px-6 py-5">
              <div>
                <h2 id="create-community-title" className="text-lg font-semibold text-foreground">
                  Create a community
                </h2>
                <p className="mt-1 text-sm text-muted">Build a space for people to connect.</p>
              </div>

              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                aria-label="Close"
                className="rounded-lg p-2 text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="max-h-[65vh] space-y-5 overflow-y-auto px-6 py-5">
                {/* Name */}
                <div className="space-y-2">
                  <label htmlFor="community-name" className="text-sm font-medium text-foreground">
                    Community name
                    <span className="ml-1 text-danger">*</span>
                  </label>

                  <input
                    id="community-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="e.g. Gaming Hub"
                    disabled={isSubmitting}
                    className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground transition-colors outline-none placeholder:text-muted focus:border-accent disabled:opacity-60"
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <label
                    htmlFor="community-description"
                    className="text-sm font-medium text-foreground"
                  >
                    Description
                    <span className="ml-2 font-normal text-muted">(Optional)</span>
                  </label>

                  <textarea
                    id="community-description"
                    rows={3}
                    maxLength={500}
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    placeholder="What is this community about?"
                    disabled={isSubmitting}
                    className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground transition-colors outline-none placeholder:text-muted focus:border-accent disabled:opacity-60"
                  />

                  <p className="text-right text-xs text-muted">{description.length}/500</p>
                </div>

                {/* Icon */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-foreground">Choose an icon</label>

                  <div className="flex flex-wrap gap-2">
                    {communityIconOptions.map((option) => {
                      const Icon = option.icon;
                      const isSelected = icon === option.value;

                      return (
                        <button
                          key={option.value}
                          type="button"
                          title={option.label}
                          aria-label={option.label}
                          aria-pressed={isSelected}
                          onClick={() => setIcon(option.value)}
                          disabled={isSubmitting}
                          className={`flex size-11 items-center justify-center rounded-xl border transition-all ${
                            isSelected
                              ? "border-accent bg-accent/10 text-accent"
                              : "border-border bg-background text-muted hover:bg-surface-hover hover:text-foreground"
                          }`}
                        >
                          <Icon size={21} />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Color */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-foreground">Community color</label>

                  <div className="flex flex-wrap items-center gap-3">
                    {communityColors.map((option) => {
                      const isSelected = color === option;

                      return (
                        <button
                          key={option}
                          type="button"
                          title={option}
                          aria-label={`Select color ${option}`}
                          aria-pressed={isSelected}
                          onClick={() => setColor(option)}
                          disabled={isSubmitting}
                          className="flex size-8 items-center justify-center rounded-full transition-transform hover:scale-110 disabled:opacity-60"
                          style={{ backgroundColor: option }}
                        >
                          {isSelected && <Check size={17} className="text-white" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Visibility */}
                <div className="space-y-3">
                  <label className="text-sm font-medium text-foreground">
                    Community visibility
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    {(["public", "private"] as const).map((option) => {
                      const isSelected = visibility === option;

                      return (
                        <button
                          key={option}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => setVisibility(option)}
                          disabled={isSubmitting}
                          className={`rounded-xl border p-3 text-left transition-colors ${
                            isSelected
                              ? "border-accent bg-accent/10"
                              : "border-border bg-background hover:bg-surface-hover"
                          }`}
                        >
                          <p className="text-sm font-medium text-foreground capitalize">{option}</p>
                          <p className="mt-1 text-xs leading-relaxed text-muted">
                            {option === "public"
                              ? "Anyone can discover and join."
                              : "Only invited members can join."}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 border-t border-border bg-surface px-6 py-4">
                <button
                  type="button"
                  onClick={handleClose}
                  disabled={isSubmitting}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-surface-hover hover:text-foreground disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSubmitting || name.trim().length < 2}
                  className="flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-medium text-background transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <LoaderCircle size={16} className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create community"
                  )}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
