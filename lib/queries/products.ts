import { demoProducts } from "@/lib/demo-products";
import { createPublicSupabase } from "@/lib/supabase/public";
import type { Product } from "@/lib/types";
import { clamp } from "@/lib/utils";

export type ProductFilters = {
  q?: string;
  category?: string;
  storeSlug?: string;
  brandSlug?: string;
  organizationSlug?: string;
  featured?: boolean;
  limit?: number;
  offset?: number;
};

const productSelect = [
  "*",
  "store:stores(id,name,slug)",
  "brand:brands(id,name,slug)",
  "organization:organizations(id,legal_name,slug)",
  "category:categories(id,name,slug)",
].join(",");

export async function getProducts(filters: ProductFilters = {}): Promise<Product[]> {
  const rawLimit = filters.limit ?? 24;
  const rawOffset = filters.offset ?? 0;
  const limit = clamp(Number.isFinite(rawLimit) ? rawLimit : 24, 1, 100);
  const offset = Math.max(Number.isFinite(rawOffset) ? rawOffset : 0, 0);
  const supabase = createPublicSupabase();

  if (!supabase) {
    return demoProducts
      .filter((product) => !filters.q || product.name.toLowerCase().includes(filters.q.toLowerCase()))
      .filter((product) => !filters.category || product.category?.slug === filters.category)
      .filter((product) => !filters.storeSlug || product.store?.slug === filters.storeSlug)
      .filter((product) => !filters.brandSlug || product.brand?.slug === filters.brandSlug)
      .filter((product) => !filters.organizationSlug || product.organization?.slug === filters.organizationSlug)
      .filter((product) => filters.featured === undefined || product.is_featured === filters.featured)
      .slice(offset, offset + limit);
  }

  let categoryId: string | undefined;
  let storeId: string | undefined;
  let brandId: string | undefined;
  let organizationId: string | undefined;

  if (filters.category) {
    const { data } = await supabase.from("categories").select("id").eq("slug", filters.category).maybeSingle();
    categoryId = data?.id;
    if (!categoryId) return [];
  }

  if (filters.storeSlug) {
    const { data } = await supabase.from("stores").select("id").eq("slug", filters.storeSlug).maybeSingle();
    storeId = data?.id;
    if (!storeId) return [];
  }

  if (filters.brandSlug) {
    const { data } = await supabase.from("brands").select("id").eq("slug", filters.brandSlug).maybeSingle();
    brandId = data?.id;
    if (!brandId) return [];
  }

  if (filters.organizationSlug) {
    const { data } = await supabase.from("organizations").select("id").eq("slug", filters.organizationSlug).maybeSingle();
    organizationId = data?.id;
    if (!organizationId) return [];
  }

  let query = supabase
    .from("products")
    .select(productSelect)
    .eq("status", "active")
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (filters.q) query = query.ilike("name", `%${filters.q.replace(/[%_]/g, "")}%`);
  if (categoryId) query = query.eq("category_id", categoryId);
  if (storeId) query = query.eq("store_id", storeId);
  if (brandId) query = query.eq("brand_id", brandId);
  if (organizationId) query = query.eq("organization_id", organizationId);
  if (filters.featured !== undefined) query = query.eq("is_featured", filters.featured);

  const { data, error } = await query;
  if (error) {
    console.error("getProducts", error);
    return [];
  }

  return (data ?? []) as unknown as Product[];
}

export async function getProductById(id: string) {
  const supabase = createPublicSupabase();
  if (!supabase) return demoProducts.find((product) => product.id === id) ?? null;

  const { data } = await supabase
    .from("products")
    .select(productSelect)
    .eq("id", id)
    .maybeSingle();

  return (data as unknown as Product | null) ?? null;
}

export async function getProductBySlug(slug: string) {
  const supabase = createPublicSupabase();
  if (!supabase) return demoProducts.find((product) => product.slug === slug) ?? null;

  const { data } = await supabase
    .from("products")
    .select(productSelect)
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle();

  return (data as unknown as Product | null) ?? null;
}
