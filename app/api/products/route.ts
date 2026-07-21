import { NextResponse } from "next/server";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { getProducts } from "@/lib/queries/products";
import { productInputSchema } from "@/lib/validation/product";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const products = await getProducts({
    q: url.searchParams.get("q") || undefined,
    category: url.searchParams.get("category") || undefined,
    storeSlug: url.searchParams.get("store") || undefined,
    limit: Number(url.searchParams.get("limit") || 24),
    offset: Number(url.searchParams.get("offset") || 0),
  });
  return NextResponse.json({ products }, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
}

export async function POST(request: Request) {
  try {
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);
    if (!["seller", "admin"].includes(viewer.profile?.role ?? "buyer")) return jsonError("Akses penjual diperlukan.", 403);

    const input = productInputSchema.parse(await request.json());
    const { data, error } = await supabase
      .from("products")
      .insert({ ...input, seller_id: viewer.id })
      .select("*, store:stores(id,name,slug), category:categories(id,name,slug)")
      .single();

    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ product: data }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
