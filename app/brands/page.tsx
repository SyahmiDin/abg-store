import Link from "next/link";
import { getBrands } from "@/lib/queries/brands";

export default async function BrandsPage() {
  const brands = await getBrands();

  return (
    <div className="page">
      <div className="page-heading">
        <div><h1>Semua jenama</h1><p>Terokai produk berdasarkan jenama dan syarikat pemiliknya.</p></div>
      </div>

      <div className="brand-grid">
        {brands.map((brand) => (
          <Link className="brand-card" href={`/brand/${brand.slug}`} key={brand.id}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={brand.logo_url || "/images/promos/store-logo.svg"} alt="" />
            <div>
              <span className="workspace-label">Jenama</span>
              <h2>{brand.name}</h2>
              <p>{brand.description}</p>
              <small>{brand.organization?.legal_name}</small>
            </div>
          </Link>
        ))}
      </div>

      {!brands.length && <div className="empty-state">Tiada jenama aktif.</div>}
    </div>
  );
}
