import { z } from "zod";

export const storeInputSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug: z.string().trim().min(3).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(1000).nullable().optional(),
  logo_url: z.string().trim().url().max(1000).nullable().optional(),
  banner_url: z.string().trim().url().max(1000).nullable().optional(),
});

export const storeModerationSchema = z.object({
  status: z.enum(["pending", "active", "suspended", "rejected"]),
});
