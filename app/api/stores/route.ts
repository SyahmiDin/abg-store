import { NextResponse } from "next/server";
import { getApiViewer } from "@/lib/auth";
import { handleRouteError, jsonError } from "@/lib/api";
import { createServerSupabase } from "@/lib/supabase/server";
import { sellerWorkspaceSchema } from "@/lib/validation/store";

const storeSelect = "*, organization:organizations(id,legal_name,slug), brand:brands(id,name,slug)";

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);

  const { data, error } = await supabase
    .from("stores")
    .select(storeSelect)
    .eq("status", "active")
    .order("name");

  if (error) return jsonError(error.message, 400);
  return NextResponse.json(
    { stores: data },
    { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } },
  );
}

export async function POST(request: Request) {
  try {
    const { supabase, viewer } = await getApiViewer();
    if (!supabase) return jsonError("Supabase belum dikonfigurasi.", 503);
    if (!viewer) return jsonError("Log masuk diperlukan.", 401);

    const input = sellerWorkspaceSchema.parse(await request.json());
    const { data, error } = await supabase.rpc("create_seller_workspace", {
      p_legal_name: input.legal_name,
      p_registration_number: input.registration_number ?? null,
      p_organization_slug: input.organization_slug,
      p_brand_name: input.brand_name,
      p_brand_slug: input.brand_slug,
      p_store_name: input.store_name,
      p_store_slug: input.store_slug,
      p_description: input.description ?? null,
      p_logo_url: input.logo_url || null,
      p_banner_url: input.banner_url || null,
    });

    if (error) return jsonError(error.message, 400);
    return NextResponse.json({ store: data }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
