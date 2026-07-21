import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getSellerStore } from "@/lib/queries/stores";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Category, Product } from "@/lib/types";
import { ProductForm } from "@/components/seller/product-form";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const viewer = await requireRole(["seller", "admin"], `/seller/products/${id}/edit`);
  const store = await getSellerStore(viewer.id);
  if (!store || store.status !== "active") redirect("/seller");
  const supabase = await createServerSupabase();
  if (!supabase) notFound();
  const [{ data: product }, { data: categories }] = await Promise.all([
    supabase.from("products").select("*").eq("id", id).eq("store_id", store.id).maybeSingle(),
    supabase.from("categories").select("*").order("name"),
  ]);
  if (!product) notFound();
  return <div className="page"><div className="page-heading"><div><h1>Edit produk</h1><p>Kemas kini butiran, harga dan stok.</p></div></div><ProductForm store={store} categories={(categories ?? []) as Category[]} product={product as Product} /></div>;
}
