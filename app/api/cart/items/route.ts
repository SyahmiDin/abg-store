import { NextResponse } from "next/server";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { cartItemSchema } from "@/lib/validation/cart";

export async function POST(request: Request) {
  try {
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);

    const input = cartItemSchema.parse(await request.json());
    const { data, error } = await supabase.rpc("add_cart_item", {
      p_product_id: input.product_id,
      p_quantity: input.quantity,
    });

    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ item: data }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
