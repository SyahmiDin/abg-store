import { NextResponse } from "next/server";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { createServerSupabase } from "@/lib/supabase/server";
import { storeInputSchema } from "@/lib/validation/store";

const storeSelect = "*, organization:organizations(id,legal_name,slug), brand:brands(id,name,slug)";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const supabase = await createServerSupabase();
  if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);

  const { data, error } = await supabase.from("stores").select(storeSelect).eq("slug", slug).maybeSingle();
  if (error) return jsonError(error.message, 400);
  if (!data) return jsonError("Kedai tidak ditemui.", 404);
  return NextResponse.json({ store: data });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await params;
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);

    const input = storeInputSchema.partial().parse(await request.json());
    const { data, error } = await supabase
      .from("stores")
      .update(input)
      .eq("slug", slug)
      .select(storeSelect)
      .single();

    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ store: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
