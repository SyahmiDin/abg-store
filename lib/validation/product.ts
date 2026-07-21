import { z } from "zod";

export const productInputSchema = z.object({
  name: z.string().trim().min(3).max(160),
  slug: z.string().trim().min(3).max(180).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: z.string().trim().max(4000).nullable().optional(),
  category_id: z.string().uuid(),
  store_id: z.string().uuid(),
  price_cents: z.coerce.number().int().min(0).max(100_000_000),
  stock_quantity: z.coerce.number().int().min(0).max(1_000_000),
  thumbnail_url: z.string().trim().max(1000).nullable().optional(),
  status: z.enum(["draft", "active", "archived"]).default("draft"),
  is_featured: z.coerce.boolean().default(false),
});

export const productUpdateSchema = productInputSchema.partial().omit({ store_id: true });
