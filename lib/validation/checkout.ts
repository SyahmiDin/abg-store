import { z } from "zod";

export const checkoutSchema = z.object({
  recipient_name: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(30),
  line_1: z.string().trim().min(5).max(200),
  line_2: z.string().trim().max(200).optional().default(""),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postcode: z.string().trim().regex(/^\d{5}$/, "Poskod mesti mempunyai 5 digit."),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
