import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { getSellerStore } from "@/lib/queries/stores";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { StoreOnboardingForm } from "@/components/seller/store-onboarding-form";
import { DeleteProductButton } from "@/components/seller/delete-product-button";

export default async function SellerPage() {
  const viewer = await requireViewer("/seller");
  const store = await getSellerStore(viewer.id);

  if (!store) return <div className="page"><div className="page-heading"><div><h1>Panel penjual</h1><p>Daftarkan kedai untuk mula menjual.</p></div></div><StoreOnboardingForm /></div>;

  if (store.status !== "active") {
    return <div className="page"><div className="page-heading"><div><h1>{store.name}</h1><p>Status permohonan kedai anda.</p></div></div><div className="panel"><span className={`status ${store.status}`}>{store.status}</span><h2>Permohonan sedang diproses</h2><p style={{ color: "var(--muted)", lineHeight: 1.7 }}>Admin perlu mengaktifkan kedai sebelum produk boleh diterbitkan. Hubungi pentadbir jika maklumat tambahan diperlukan.</p></div></div>;
  }

  const supabase = await createServerSupabase();
  const { data } = supabase ? await supabase.from("products").select("*").eq("store_id", store.id).order("created_at", { ascending: false }) : { data: [] };
  const products = (data ?? []) as Product[];
  const inventoryValue = products.reduce((sum, product) => sum + product.price_cents * product.stock_quantity, 0);

  return (
    <div className="page">
      <div className="page-heading"><div><h1>{store.name}</h1><p>Urus katalog, stok dan status penerbitan produk.</p></div><Link className="button button-primary" href="/seller/products/new">Tambah produk</Link></div>
      <div className="dashboard-grid"><div className="metric"><span>Jumlah produk</span><strong>{products.length}</strong></div><div className="metric"><span>Produk aktif</span><strong>{products.filter((p) => p.status === "active").length}</strong></div><div className="metric"><span>Jumlah stok</span><strong>{products.reduce((sum, p) => sum + p.stock_quantity, 0)}</strong></div><div className="metric"><span>Nilai inventori</span><strong style={{ fontSize: 21 }}>{formatCurrency(inventoryValue)}</strong></div></div>
      <div className="panel table-wrap"><table><thead><tr><th>Produk</th><th>Harga</th><th>Stok</th><th>Status</th><th>Tindakan</th></tr></thead><tbody>{products.map((product) => <tr key={product.id}><td><strong>{product.name}</strong></td><td>{formatCurrency(product.price_cents)}</td><td>{product.stock_quantity}</td><td><span className={`status ${product.status}`}>{product.status}</span></td><td><div style={{ display: "flex", gap: 8 }}><Link className="button button-small" href={`/seller/products/${product.id}/edit`}>Edit</Link><DeleteProductButton productId={product.id} /></div></td></tr>)}</tbody></table>{!products.length && <div className="empty-state">Belum ada produk dalam kedai ini.</div>}</div>
    </div>
  );
}
