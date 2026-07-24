import { z } from "zod";

const slugSchema = z.string().trim().min(3).max(140).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
const optionalUrl = z.union([
  z.string().trim().max(1000).regex(/^(?:https?:\/\/|\/)/, "Gunakan URL https:// atau path awam bermula dengan /."),
  z.literal(""),
]).nullable().optional();

export const sellerWorkspaceSchema = z.object({
  legal_name: z.string().trim().min(3).max(180),
  registration_number: z.string().trim().max(80).nullable().optional(),
  organization_slug: slugSchema,
  brand_name: z.string().trim().min(2).max(120),
  brand_slug: slugSchema,
  store_name: z.string().trim().min(3).max(120),
  store_slug: slugSchema,
  description: z.string().trim().max(1000).nullable().optional(),
  logo_url: optionalUrl,
  banner_url: optionalUrl,
});

export const storeInputSchema = z.object({
  name: z.string().trim().min(3).max(120),
  slug: slugSchema,
  description: z.string().trim().max(1000).nullable().optional(),
  logo_url: optionalUrl,
  banner_url: optionalUrl,
});

export const storeModerationSchema = z.object({
  status: z.enum(["pending", "active", "suspended", "rejected"]),
});
