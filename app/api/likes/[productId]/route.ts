import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";

const idSchema = z.string().uuid();

export async function POST(_: Request, { params }: { params: Promise<{ productId: string }> }) {
  try {
    const { productId } = await params;
    idSchema.parse(productId);
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);

    const { error } = await supabase.from("likes").upsert({ user_id: viewer.id, product_id: productId }, { onConflict: "user_id,product_id" });
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ liked: true }, { status: 201 });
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

    const { error } = await supabase.from("likes").delete().eq("user_id", viewer.id).eq("product_id", productId);
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ liked: false });
  } catch (error) {
    return handleRouteError(error);
  }
}
