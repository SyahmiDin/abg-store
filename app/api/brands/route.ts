import { NextResponse } from "next/server";
import { getBrands } from "@/lib/queries/brands";

export async function GET() {
  const brands = await getBrands();
  return NextResponse.json(
    { brands },
    { headers: { "Cache-Control": "public, s-maxage=120, stale-while-revalidate=600" } },
  );
}
