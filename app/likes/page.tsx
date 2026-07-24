import { requireViewer } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import { ProductGrid } from "@/components/products/product-grid";
import type { Product } from "@/lib/types";

export default async function LikesPage() {
  const viewer = await requireViewer("/likes");
  const supabase = await createServerSupabase();
  let products: Product[] = [];

  if (supabase) {
    const { data } = await supabase
      .from("likes")
      .select("product:products(*, store:stores(id,name,slug), brand:brands(id,name,slug), organization:organizations(id,legal_name,slug), category:categories(id,name,slug))")
      .eq("user_id", viewer.id)
      .order("created_at", { ascending: false });
    products = (data ?? []).map((row) => ({ ...(row.product as unknown as Product), liked: true }));
  }

  return <div className="page"><div className="page-heading"><div><h1>Produk disukai</h1><p>Simpan pilihan untuk dilihat semula kemudian.</p></div></div><ProductGrid products={products} /></div>;
}
