import { NextResponse } from "next/server";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { createServerSupabase } from "@/lib/supabase/server";
import { storeInputSchema } from "@/lib/validation/store";

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
  const { data, error } = await supabase.from("stores").select("*").eq("status", "active").order("name");
  if (error) return jsonError(error.message, 400);
  return NextResponse.json({ stores: data }, { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } });
}

export async function POST(request: Request) {
  try {
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);

    const input = storeInputSchema.parse(await request.json());
    const { data, error } = await supabase
      .from("stores")
      .insert({ ...input, owner_id: viewer.id, status: "pending" })
      .select()
      .single();

    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ store: data }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
