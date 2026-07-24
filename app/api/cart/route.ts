import { NextResponse } from "next/server";
import { getApiViewer } from "@/lib/auth";
import { jsonError } from "@/lib/api";

export async function GET() {
  const { supabase, viewer } = await getApiViewer();
  if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
  if (!viewer) return jsonError("Log masuk diperlukan.", 401);

  const { data: cart, error: cartError } = await supabase.from("carts").select("id").eq("user_id", viewer.id).single();
  if (cartError) return jsonError(cartError.message, 400);

  const { data, error } = await supabase
    .from("cart_items")
    .select("quantity, product:products(*, store:stores(id,name,slug), brand:brands(id,name,slug), organization:organizations(id,legal_name,slug), category:categories(id,name,slug))")
    .eq("cart_id", cart.id)
    .order("created_at", { ascending: false });

  if (error) return jsonError(error.message, 400);
  const items = (data ?? []).flatMap((item) => {
    const product = Array.isArray(item.product) ? item.product[0] : item.product;
    return product ? [{ product_id: product.id as string, quantity: item.quantity, product }] : [];
  });
  return NextResponse.json({ items });
}
