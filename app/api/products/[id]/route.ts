import { NextResponse } from "next/server";
import { z } from "zod";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { createServerSupabase } from "@/lib/supabase/server";
import { productUpdateSchema } from "@/lib/validation/product";

const idSchema = z.string().uuid();
const managerRoles = ["owner", "admin", "manager"];
const productSelect = "*, store:stores(id,name,slug), brand:brands(id,name,slug), organization:organizations(id,legal_name,slug), category:categories(id,name,slug)";

async function canManageProduct(
  supabase: NonNullable<Awaited<ReturnType<typeof createServerSupabase>>>,
  userId: string,
  organizationId: string,
  isPlatformAdmin: boolean,
) {
  if (isPlatformAdmin) return true;

  const { data } = await supabase
    .from("organization_members")
    .select("role")
    .eq("organization_id", organizationId)
    .eq("user_id", userId)
    .maybeSingle();

  return Boolean(data && managerRoles.includes(data.role));
}

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    idSchema.parse(id);
    const supabase = await createServerSupabase();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);

    const { data, error } = await supabase.from("products").select(productSelect).eq("id", id).maybeSingle();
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

    const { data: existing, error: existingError } = await supabase
      .from("products")
      .select("id,organization_id")
      .eq("id", id)
      .maybeSingle();

    if (existingError) return jsonError(existingError.message, 400);
    if (!existing) return jsonError("Produk tidak ditemui.", 404);

    const allowed = await canManageProduct(
      supabase,
      viewer.id,
      existing.organization_id,
      viewer.profile?.role === "admin",
    );
    if (!allowed) return jsonError("Anda tidak dibenarkan mengurus produk ini.", 403);

    const input = productUpdateSchema.parse(await request.json());
    const { data, error } = await supabase
      .from("products")
      .update(input)
      .eq("id", id)
      .select(productSelect)
      .single();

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

    const { data: existing, error: existingError } = await supabase
      .from("products")
      .select("id,organization_id")
      .eq("id", id)
      .maybeSingle();

    if (existingError) return jsonError(existingError.message, 400);
    if (!existing) return jsonError("Produk tidak ditemui.", 404);

    const allowed = await canManageProduct(
      supabase,
      viewer.id,
      existing.organization_id,
      viewer.profile?.role === "admin",
    );
    if (!allowed) return jsonError("Anda tidak dibenarkan mengurus produk ini.", 403);

    const { error } = await supabase.from("products").update({ status: "archived" }).eq("id", id);
    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
