import Link from "next/link";
import { HeroCarousel } from "@/components/hero-carousel";
import { ProductGrid } from "@/components/products/product-grid";
import { getBrands } from "@/lib/queries/brands";
import { getProducts } from "@/lib/queries/products";

export default async function HomePage() {
  const [products, brands] = await Promise.all([
    getProducts({ limit: 24 }),
    getBrands(),
  ]);

  return (
    <>
      <HeroCarousel />
      <section className="section">
        <div className="section-heading">
          <div><h2>Kategori utama</h2><p>Struktur kategori fleksibel untuk penambahan jenis produk pada masa akan datang.</p></div>
          <div className="category-strip">
            <Link className="chip active" href="/">Semua</Link>
            <Link className="chip" href="/search?category=book">Buku</Link>
            <Link className="chip" href="/search?category=food">Makanan</Link>
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-heading">
          <div><h2>Jenama rasmi</h2><p>Setiap jenama dipautkan kepada syarikat pemilik yang sah.</p></div>
          <Link className="button" href="/brands">Semua jenama</Link>
        </div>
        <div className="brand-strip">
          {brands.map((brand) => (
            <Link className="brand-pill" href={`/brand/${brand.slug}`} key={brand.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={brand.logo_url || "/images/promos/store-logo.svg"} alt="" />
              <span><strong>{brand.name}</strong><small>{brand.organization?.legal_name}</small></span>
            </Link>
          ))}
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-heading">
          <div><h2>Semua produk</h2><p>Produk aktif daripada semua jenama.</p></div>
          <Link className="button" href="/store">Lihat kedai</Link>
        </div>
        <ProductGrid products={products} />
      </section>
    </>
  );
}
