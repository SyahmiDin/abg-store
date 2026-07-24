import { NextResponse } from "next/server";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { getProducts } from "@/lib/queries/products";
import { productInputSchema } from "@/lib/validation/product";

const productSelect = "*, store:stores(id,name,slug), brand:brands(id,name,slug), organization:organizations(id,legal_name,slug), category:categories(id,name,slug)";
const managerRoles = ["owner", "admin", "manager"];

export async function GET(request: Request) {
  const url = new URL(request.url);
  const products = await getProducts({
    q: url.searchParams.get("q") || undefined,
    category: url.searchParams.get("category") || undefined,
    storeSlug: url.searchParams.get("store") || undefined,
    brandSlug: url.searchParams.get("brand") || undefined,
    organizationSlug: url.searchParams.get("organization") || undefined,
    limit: Number(url.searchParams.get("limit") || 24),
    offset: Number(url.searchParams.get("offset") || 0),
  });

  return NextResponse.json(
    { products },
    { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } },
  );
}

export async function POST(request: Request) {
  try {
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);

    const input = productInputSchema.parse(await request.json());
    const { data: store, error: storeError } = await supabase
      .from("stores")
      .select("id,organization_id,brand_id,status")
      .eq("id", input.store_id)
      .maybeSingle();

    if (storeError) return jsonError(storeError.message, 400);
    if (!store || store.status !== "active") return jsonError("Kedai tidak aktif atau tidak ditemui.", 404);

    if (viewer.profile?.role !== "admin") {
      const { data: membership } = await supabase
        .from("organization_members")
        .select("role")
        .eq("organization_id", store.organization_id)
        .eq("user_id", viewer.id)
        .maybeSingle();

      if (!membership || !managerRoles.includes(membership.role)) {
        return jsonError("Anda tidak dibenarkan mengurus jenama ini.", 403);
      }
    }

    const { data, error } = await supabase
      .from("products")
      .insert({
        ...input,
        seller_id: viewer.id,
        organization_id: store.organization_id,
        brand_id: store.brand_id,
      })
      .select(productSelect)
      .single();

    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ product: data }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
