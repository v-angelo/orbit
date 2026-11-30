import { z } from "zod";

export const createCommunitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Community name must be at least 2 characters")
    .max(50, "Community name cannot exceed 50 characters"),

  description: z.string().trim().max(500, "Description cannot exceed 500 characters").default(""),

  icon: z.string().trim().min(1, "An icon is required").max(30).default("users"),

  color: z
    .string()
    .regex(/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/, "Invalid color")
    .default("#a78bfa"),

  visibility: z.enum(["public", "private"]).default("public"),
});

export type CreateCommunityInput = z.infer<typeof createCommunitySchema>;
