import { demoStore } from "@/lib/demo-products";
import { createPublicSupabase } from "@/lib/supabase/public";
import type { Store } from "@/lib/types";

export async function getStores(): Promise<Store[]> {
  const supabase = createPublicSupabase();
  if (!supabase) return [demoStore];

  const { data, error } = await supabase
    .from("stores")
    .select("*")
    .eq("status", "active")
    .order("name");

  if (error) return [];
  return (data ?? []) as Store[];
}

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  const supabase = createPublicSupabase();
  if (!supabase) return slug === demoStore.slug ? demoStore : null;

  const { data } = await supabase
    .from("stores")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  return (data as Store | null) ?? null;
}

export async function getSellerStore(ownerId: string): Promise<Store | null> {
  const supabase = createPublicSupabase();
  if (!supabase) return null;

  const { data } = await supabase
    .from("stores")
    .select("*")
    .eq("owner_id", ownerId)
    .maybeSingle();

  return (data as Store | null) ?? null;
}
