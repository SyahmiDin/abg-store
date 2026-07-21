import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { storeModerationSchema } from "@/lib/validation/store";

const idSchema = z.string().uuid();

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    idSchema.parse(id);
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);
    if (viewer.profile?.role !== "admin") return jsonError("Akses admin diperlukan.", 403);

    const { status } = storeModerationSchema.parse(await request.json());
    const { data, error } = await supabase.rpc("moderate_store", { p_store_id: id, p_status: status });
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ store: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
