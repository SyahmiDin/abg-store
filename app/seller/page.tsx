import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { getSellerStores } from "@/lib/queries/stores";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { StoreOnboardingForm } from "@/components/seller/store-onboarding-form";
import { DeleteProductButton } from "@/components/seller/delete-product-button";

const productSelect = "*, store:stores(id,name,slug), brand:brands(id,name,slug), organization:organizations(id,legal_name,slug), category:categories(id,name,slug)";

export default async function SellerPage() {
  const viewer = await requireViewer("/seller");
  const stores = await getSellerStores(viewer.id);

  if (!stores.length) {
    return (
      <div className="page">
        <div className="page-heading">
          <div><h1>Panel penjual</h1><p>Daftarkan syarikat dan jenama pertama untuk mula menjual.</p></div>
        </div>
        <StoreOnboardingForm />
      </div>
    );
  }

  const activeStores = stores.filter((store) => store.status === "active");
  const pendingStores = stores.filter((store) => store.status !== "active");

  const supabase = await createServerSupabase();
  const { data } = supabase && activeStores.length
    ? await supabase
        .from("products")
        .select(productSelect)
        .in("store_id", activeStores.map((store) => store.id))
        .order("created_at", { ascending: false })
    : { data: [] };

  const products = (data ?? []) as unknown as Product[];
  const inventoryValue = products.reduce(
    (sum, product) => sum + product.price_cents * product.stock_quantity,
    0,
  );

  const organizations = new Map<string, { legalName: string; brands: Set<string>; stores: number }>();
  for (const store of stores) {
    const current = organizations.get(store.organization_id) ?? {
      legalName: store.organization?.legal_name ?? "Syarikat",
      brands: new Set<string>(),
      stores: 0,
    };
    if (store.brand?.name) current.brands.add(store.brand.name);
    current.stores += 1;
    organizations.set(store.organization_id, current);
  }

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>Panel penjual</h1>
          <p>Urus produk merentas syarikat, jenama dan kedai daripada satu akaun.</p>
        </div>
        {activeStores.length > 0 && (
          <Link className="button button-primary" href="/seller/products/new">Tambah produk</Link>
        )}
      </div>

      <div className="workspace-grid">
        {[...organizations.entries()].map(([organizationId, organization]) => (
          <article className="workspace-card" key={organizationId}>
            <span className="workspace-label">Syarikat</span>
            <h2>{organization.legalName}</h2>
            <p>{[...organization.brands].join(", ")}</p>
            <small>{organization.stores} kedai</small>
          </article>
        ))}
      </div>

      <div className="dashboard-grid">
        <div className="metric"><span>Syarikat</span><strong>{organizations.size}</strong></div>
        <div className="metric"><span>Jenama</span><strong>{new Set(stores.map((store) => store.brand_id)).size}</strong></div>
        <div className="metric"><span>Jumlah produk</span><strong>{products.length}</strong></div>
        <div className="metric"><span>Nilai inventori</span><strong>{formatCurrency(inventoryValue)}</strong></div>
      </div>

      {pendingStores.length > 0 && (
        <section className="panel" style={{ marginBottom: 22 }}>
          <h2>Menunggu tindakan admin</h2>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Syarikat</th><th>Jenama</th><th>Kedai</th><th>Status</th></tr></thead>
              <tbody>
                {pendingStores.map((store) => (
                  <tr key={store.id}>
                    <td>{store.organization?.legal_name}</td>
                    <td>{store.brand?.name}</td>
                    <td>{store.name}</td>
                    <td><span className={`status ${store.status}`}>{store.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section className="panel">
        <div className="section-heading compact-heading">
          <div><h2>Produk semua jenama</h2><p>Produk diasingkan mengikut syarikat dan jenama untuk laporan yang tepat.</p></div>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Produk</th><th>Syarikat</th><th>Jenama</th><th>Harga</th><th>Stok</th><th>Status</th><th>Tindakan</th></tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td><strong>{product.name}</strong><br /><small>{product.store?.name}</small></td>
                  <td>{product.organization?.legal_name}</td>
                  <td>{product.brand?.name}</td>
                  <td>{formatCurrency(product.price_cents)}</td>
                  <td>{product.stock_quantity}</td>
                  <td><span className={`status ${product.status === "active" ? "active" : ""}`}>{product.status}</span></td>
                  <td>
                    <div style={{ display: "flex", gap: 8 }}>
                      <Link className="button button-small" href={`/seller/products/${product.id}/edit`}>Edit</Link>
                      <DeleteProductButton productId={product.id} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!products.length && <div className="empty-state">Belum ada produk untuk kedai aktif.</div>}
        </div>
      </section>
    </div>
  );
}
