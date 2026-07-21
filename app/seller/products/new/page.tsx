import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getSellerStore } from "@/lib/queries/stores";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import { ProductForm } from "@/components/seller/product-form";

export default async function NewProductPage() {
  const viewer = await requireRole(["seller", "admin"], "/seller/products/new");
  const store = await getSellerStore(viewer.id);
  if (!store || store.status !== "active") redirect("/seller");
  const supabase = await createServerSupabase();
  const { data } = supabase ? await supabase.from("categories").select("*").order("name") : { data: [] };
  return <div className="page"><div className="page-heading"><div><h1>Tambah produk</h1><p>Masukkan maklumat katalog dan inventori.</p></div></div><ProductForm store={store} categories={(data ?? []) as Category[]} /></div>;
}
