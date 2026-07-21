import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";

const paramsSchema = z.object({ id: z.string().uuid() });
const bodySchema = z.object({ role: z.enum(["admin", "seller", "buyer"]) });

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = paramsSchema.parse(await params);
    const { role } = bodySchema.parse(await request.json());
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);
    if (viewer.profile?.role !== "admin") return jsonError("Akses admin diperlukan.", 403);

    const { data, error } = await supabase.rpc("admin_set_user_role", { p_user_id: id, p_role: role });
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ profile: data });
  } catch (error) {
    return handleRouteError(error);
  }
}
