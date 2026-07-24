import { NextResponse } from "next/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");

  if (!secret || authorization !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminSupabase();
  const { data, error } = await admin.rpc("release_expired_chip_orders");

  if (error) {
    console.error("Unable to release expired CHIP orders", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ released: data ?? 0 });
}
