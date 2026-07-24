import { demoStores } from "@/lib/demo-products";
import { createPublicSupabase } from "@/lib/supabase/public";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Store } from "@/lib/types";

const storeSelect = "*, organization:organizations(id,legal_name,slug), brand:brands(id,name,slug)";

export async function getStores(): Promise<Store[]> {
  const supabase = createPublicSupabase();
  if (!supabase) return demoStores;

  const { data, error } = await supabase
    .from("stores")
    .select(storeSelect)
    .eq("status", "active")
    .order("name");

  if (error) {
    console.error("getStores", error);
    return [];
  }

  return (data ?? []) as unknown as Store[];
}

export async function getStoreBySlug(slug: string): Promise<Store | null> {
  const supabase = createPublicSupabase();
  if (!supabase) return demoStores.find((store) => store.slug === slug) ?? null;

  const { data, error } = await supabase
    .from("stores")
    .select(storeSelect)
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("getStoreBySlug", error);
    return null;
  }

  return (data as unknown as Store | null) ?? null;
}

export async function getSellerStores(userId: string): Promise<Store[]> {
  const supabase = await createServerSupabase();
  if (!supabase) return [];

  const { data: memberships, error: membershipError } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", userId);

  if (membershipError || !memberships?.length) return [];

  const organizationIds = memberships.map((membership) => membership.organization_id);
  const { data, error } = await supabase
    .from("stores")
    .select(storeSelect)
    .in("organization_id", organizationIds)
    .order("name");

  if (error) {
    console.error("getSellerStores", error);
    return [];
  }

  return (data ?? []) as unknown as Store[];
}

export async function getSellerStore(ownerId: string): Promise<Store | null> {
  const stores = await getSellerStores(ownerId);
  return stores[0] ?? null;
}
