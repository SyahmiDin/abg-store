import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getSellerStores } from "@/lib/queries/stores";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Category } from "@/lib/types";
import { ProductForm } from "@/components/seller/product-form";

export default async function NewProductPage() {
  const viewer = await requireRole(["seller", "admin"], "/seller/products/new");
  const stores = (await getSellerStores(viewer.id)).filter((store) => store.status === "active");
  if (!stores.length) redirect("/seller");

  const supabase = await createServerSupabase();
  const { data } = supabase
    ? await supabase.from("categories").select("*").order("name")
    : { data: [] };

  return (
    <div className="page">
      <div className="page-heading">
        <div><h1>Tambah produk</h1><p>Pilih syarikat, jenama dan kedai sebelum memasukkan maklumat inventori.</p></div>
      </div>
      <ProductForm stores={stores} categories={(data ?? []) as Category[]} />
    </div>
  );
}
