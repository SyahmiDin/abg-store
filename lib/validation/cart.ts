import { z } from "zod";

export const cartItemSchema = z.object({
  product_id: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
});

export const cartQuantitySchema = z.object({
  quantity: z.coerce.number().int().min(1).max(99),
});
