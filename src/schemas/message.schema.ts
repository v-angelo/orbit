import { z } from "zod";

export const createMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message cannot exceed 2000 characters"),

  replyTo: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid reply message ID")
    .nullable()
    .optional()
    .default(null),
});

export type CreateMessageInput = z.infer<typeof createMessageSchema>;

export const updateMessageSchema = z.object({
  content: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(2000, "Message cannot exceed 2000 characters"),
});

export type UpdateMessageInput = z.infer<typeof updateMessageSchema>;

export const toggleReactionSchema = z.object({
  emoji: z
    .string()
    .trim()
    .min(1, "Reaction emoji is required")
    .max(32, "Reaction emoji cannot exceed 32 characters"),
});

export type ToggleReactionInput = z.infer<typeof toggleReactionSchema>;
