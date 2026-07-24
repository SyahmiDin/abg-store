import { requireRole } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Brand, Organization, Profile, Store } from "@/lib/types";
import { StoreModeration } from "@/components/admin/store-moderation";

const storeSelect = "*, organization:organizations(id,legal_name,slug), brand:brands(id,name,slug)";

export default async function AdminPage() {
  await requireRole(["admin"], "/admin");
  const supabase = await createServerSupabase();
  if (!supabase) return <div className="page"><div className="empty-state">Supabase belum dikonfigurasi.</div></div>;

  const [profilesResult, storesResult, productsResult, pendingResult, organizationsResult, brandsResult] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("stores").select(storeSelect).order("created_at", { ascending: false }),
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("stores").select(storeSelect).eq("status", "pending").order("created_at"),
    supabase.from("organizations").select("*").order("legal_name"),
    supabase.from("brands").select("*").order("name"),
  ]);

  const profiles = (profilesResult.data ?? []) as Profile[];
  const stores = (storesResult.data ?? []) as unknown as Store[];
  const pending = (pendingResult.data ?? []) as unknown as Store[];
  const organizations = (organizationsResult.data ?? []) as Organization[];
  const brands = (brandsResult.data ?? []) as Brand[];

  return (
    <div className="page">
      <div className="page-heading">
        <div><h1>Panel admin</h1><p>Pantau pengguna, syarikat, jenama, kedai dan katalog.</p></div>
      </div>

      <div className="dashboard-grid">
        <div className="metric"><span>Pengguna</span><strong>{profiles.length}</strong></div>
        <div className="metric"><span>Syarikat</span><strong>{organizations.length}</strong></div>
        <div className="metric"><span>Jenama</span><strong>{brands.length}</strong></div>
        <div className="metric"><span>Produk</span><strong>{productsResult.count ?? 0}</strong></div>
      </div>

      <section className="panel">
        <h2>Permohonan kedai</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Syarikat</th><th>Jenama</th><th>Kedai</th><th>Status</th><th>Tindakan</th></tr></thead>
            <tbody>
              {pending.map((store) => (
                <tr key={store.id}>
                  <td><strong>{store.organization?.legal_name}</strong></td>
                  <td>{store.brand?.name}</td>
                  <td>{store.name}<br /><small>{store.slug}</small></td>
                  <td><span className="status">{store.status}</span></td>
                  <td><StoreModeration storeId={store.id} /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!pending.length && <div className="empty-state">Tiada permohonan baharu.</div>}
        </div>
      </section>

      <section className="panel" style={{ marginTop: 22 }}>
        <h2>Kedai aktif</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Syarikat</th><th>Jenama</th><th>Kedai</th><th>Status</th></tr></thead>
            <tbody>
              {stores.filter((store) => store.status === "active").map((store) => (
                <tr key={store.id}>
                  <td>{store.organization?.legal_name}</td>
                  <td>{store.brand?.name}</td>
                  <td>{store.name}</td>
                  <td><span className="status active">{store.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel" style={{ marginTop: 22 }}>
        <h2>Pengguna terkini</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Nama</th><th>Nama pengguna</th><th>Peranan platform</th><th>Tarikh daftar</th></tr></thead>
            <tbody>
              {profiles.map((profile) => (
                <tr key={profile.id}>
                  <td>{profile.full_name || "Tanpa nama"}</td>
                  <td>{profile.username || "-"}</td>
                  <td><span className={`status ${profile.role === "seller" ? "active" : ""}`}>{profile.role}</span></td>
                  <td>{new Date(profile.created_at).toLocaleDateString("ms-MY")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
