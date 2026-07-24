import { demoBrands } from "@/lib/demo-products";
import { createPublicSupabase } from "@/lib/supabase/public";
import type { Brand } from "@/lib/types";

const brandSelect = "*, organization:organizations(id,legal_name,slug)";

export async function getBrands(): Promise<Brand[]> {
  const supabase = createPublicSupabase();
  if (!supabase) return demoBrands;

  const { data, error } = await supabase
    .from("brands")
    .select(brandSelect)
    .eq("status", "active")
    .order("name");

  if (error) {
    console.error("getBrands", error);
    return [];
  }

  return (data ?? []) as unknown as Brand[];
}

export async function getBrandBySlug(slug: string): Promise<Brand | null> {
  const supabase = createPublicSupabase();
  if (!supabase) return demoBrands.find((brand) => brand.slug === slug) ?? null;

  const { data, error } = await supabase
    .from("brands")
    .select(brandSelect)
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  if (error) {
    console.error("getBrandBySlug", error);
    return null;
  }

  return (data as unknown as Brand | null) ?? null;
}
