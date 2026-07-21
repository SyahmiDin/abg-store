import Link from "next/link";
import { getStores } from "@/lib/queries/stores";

export default async function StoresPage() {
  const stores = await getStores();
  return (
    <div className="page">
      <div className="page-heading"><div><h1>Semua kedai</h1><p>Terokai katalog daripada penjual aktif.</p></div><Link className="button button-primary" href="/seller">Buka kedai</Link></div>
      <div className="store-grid">
        {stores.map((store) => (
          <Link className="store-card" href={`/store/${store.slug}`} key={store.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="store-logo" src={store.logo_url || "/images/promos/store-logo.svg"} alt="" />
            <div><h3 style={{ margin: "0 0 6px" }}>{store.name}</h3><p style={{ margin: 0, color: "var(--muted)", lineHeight: 1.5 }}>{store.description}</p></div>
          </Link>
        ))}
      </div>
    </div>
  );
}
