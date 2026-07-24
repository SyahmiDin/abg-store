import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getBrandBySlug } from "@/lib/queries/brands";
import { getProducts } from "@/lib/queries/products";

export async function GET(_: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) return jsonError("Jenama tidak ditemui.", 404);

  const products = await getProducts({ brandSlug: slug, limit: 100 });
  return NextResponse.json({ brand, products });
}
