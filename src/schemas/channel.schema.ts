import { z } from "zod";

export const createChannelSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Channel name is required")
    .max(50, "Channel name cannot exceed 50 characters"),

  type: z.enum(["text", "voice"]),

  position: z.number().int().min(0).default(0),
});

export type CreateChannelInput = z.infer<typeof createChannelSchema>;

export const updateChannelSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Channel name is required")
      .max(50, "Channel name cannot exceed 50 characters")
      .optional(),

    position: z.number().int().min(0).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  });

export type UpdateChannelInput = z.infer<typeof updateChannelSchema>;

export const reorderChannelsSchema = z
  .object({
    type: z.enum(["text", "voice"]),

    channelIds: z.array(z.string().min(1)).min(1, "At least one channel is required"),
  })
  .refine((data) => new Set(data.channelIds).size === data.channelIds.length, {
    message: "Channel IDs must be unique",
    path: ["channelIds"],
  });

export type ReorderChannelsInput = z.infer<typeof reorderChannelsSchema>;
