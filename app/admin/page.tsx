import { requireRole } from "@/lib/auth";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Profile, Store } from "@/lib/types";
import { StoreModeration } from "@/components/admin/store-moderation";

export default async function AdminPage() {
  await requireRole(["admin"], "/admin");
  const supabase = await createServerSupabase();
  if (!supabase) return <div className="page"><div className="empty-state">Supabase belum dikonfigurasi.</div></div>;

  const [profilesResult, storesResult, productsResult, pendingResult] = await Promise.all([
    supabase.from("profiles").select("*").order("created_at", { ascending: false }).limit(100),
    supabase.from("stores").select("*").order("created_at", { ascending: false }),
    supabase.from("products").select("id", { count: "exact", head: true }),
    supabase.from("stores").select("*").eq("status", "pending").order("created_at"),
  ]);

  const profiles = (profilesResult.data ?? []) as Profile[];
  const stores = (storesResult.data ?? []) as Store[];
  const pending = (pendingResult.data ?? []) as Store[];

  return (
    <div className="page">
      <div className="page-heading"><div><h1>Panel admin</h1><p>Pantau pengguna, penjual, katalog dan permohonan kedai.</p></div></div>
      <div className="dashboard-grid">
        <div className="metric"><span>Pengguna</span><strong>{profiles.length}</strong></div>
        <div className="metric"><span>Penjual aktif</span><strong>{stores.filter((s) => s.status === "active").length}</strong></div>
        <div className="metric"><span>Produk</span><strong>{productsResult.count ?? 0}</strong></div>
        <div className="metric"><span>Menunggu kelulusan</span><strong>{pending.length}</strong></div>
      </div>
      <section className="panel">
        <h2>Permohonan kedai</h2>
        <div className="table-wrap">
          <table><thead><tr><th>Kedai</th><th>Slug</th><th>Status</th><th>Tindakan</th></tr></thead><tbody>
            {pending.map((store) => <tr key={store.id}><td><strong>{store.name}</strong></td><td>{store.slug}</td><td><span className="status">{store.status}</span></td><td><StoreModeration storeId={store.id} /></td></tr>)}
          </tbody></table>
          {!pending.length && <div className="empty-state">Tiada permohonan baharu.</div>}
        </div>
      </section>
      <section className="panel" style={{ marginTop: 22 }}>
        <h2>Pengguna terkini</h2>
        <div className="table-wrap"><table><thead><tr><th>Nama</th><th>Nama pengguna</th><th>Peranan</th><th>Tarikh daftar</th></tr></thead><tbody>
          {profiles.map((profile) => <tr key={profile.id}><td>{profile.full_name || "Tanpa nama"}</td><td>{profile.username || "-"}</td><td><span className={`status ${profile.role === "seller" ? "active" : ""}`}>{profile.role}</span></td><td>{new Date(profile.created_at).toLocaleDateString("ms-MY")}</td></tr>)}
        </tbody></table></div>
      </section>
    </div>
  );
}
