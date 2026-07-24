import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { cartQuantitySchema } from "@/lib/validation/cart";

const idSchema = z.string().uuid();

export async function PATCH(request: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const { productId } = await params;
    idSchema.parse(productId);
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);
    const { quantity } = cartQuantitySchema.parse(await request.json());

    const { data: cart } = await supabase.from("carts").select("id").eq("user_id", viewer.id).single();
    if (!cart) return jsonError("Troli tidak ditemui.", 404);

    const { data, error } = await supabase.rpc("set_cart_item_quantity", {
      p_product_id: productId,
      p_quantity: quantity,
    });
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ ok: true, item: data });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const { productId } = await params;
    idSchema.parse(productId);
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);

    const { data: cart } = await supabase.from("carts").select("id").eq("user_id", viewer.id).single();
    if (!cart) return jsonError("Troli tidak ditemui.", 404);

    const { error } = await supabase.from("cart_items").delete().eq("cart_id", cart.id).eq("product_id", productId);
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
