import { NextResponse } from "next/server";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { profileInputSchema } from "@/lib/validation/profile";

export async function GET() {
  const { supabase, viewer } = await getApiViewer();
  if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
  if (!viewer) return jsonError("Log masuk diperlukan.", 401);
  return NextResponse.json({ profile: viewer.profile, email: viewer.email });
}

export async function PUT(request: Request) {
  try {
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);

    const input = profileInputSchema.parse(await request.json());
    const payload = Object.fromEntries(Object.entries(input).map(([key, value]) => [key, value === "" ? null : value]));
    const { data, error } = await supabase.from("profiles").update(payload).eq("id", viewer.id).select().single();
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ profile: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
