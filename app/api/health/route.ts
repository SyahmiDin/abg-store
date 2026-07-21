import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createServerSupabase();
  if (!supabase) return NextResponse.json({ status: "degraded", database: "not_configured" }, { status: 503 });
  const startedAt = Date.now();
  const { error } = await supabase.from("categories").select("id", { head: true, count: "exact" }).limit(1);
  return NextResponse.json({ status: error ? "degraded" : "ok", database: error ? "unavailable" : "ok", latency_ms: Date.now() - startedAt }, { status: error ? 503 : 200 });
}
