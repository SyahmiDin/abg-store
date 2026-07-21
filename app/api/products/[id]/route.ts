import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { createServerSupabase } from "@/lib/supabase/server";
import { productUpdateSchema } from "@/lib/validation/product";

const idSchema = z.string().uuid();

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    idSchema.parse(id);
    const supabase = await createServerSupabase();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    const { data, error } = await supabase.from("products").select("*, store:stores(id,name,slug), category:categories(id,name,slug)").eq("id", id).maybeSingle();
    if (error) return jsonError(error.message, 400);
    if (!data) return jsonError("Produk tidak ditemui.", 404);
    return NextResponse.json({ product: data });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    idSchema.parse(id);
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);
    if (!["seller", "admin"].includes(viewer.profile?.role ?? "buyer")) return jsonError("Akses penjual diperlukan.", 403);

    const input = productUpdateSchema.parse(await request.json());
    const { data, error } = await supabase.from("products").update(input).eq("id", id).select().single();
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ product: data });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    idSchema.parse(id);
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);
    if (!["seller", "admin"].includes(viewer.profile?.role ?? "buyer")) return jsonError("Akses penjual diperlukan.", 403);

    const { error } = await supabase.from("products").update({ status: "archived" }).eq("id", id);
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
