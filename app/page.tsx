import Link from "next/link";
import { HeroCarousel } from "@/components/hero-carousel";
import { ProductGrid } from "@/components/products/product-grid";
import { getProducts } from "@/lib/queries/products";

export default async function HomePage() {
  const products = await getProducts({ limit: 24 });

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
        <div className="section-heading"><div><h2>Semua produk</h2><p>Produk aktif daripada semua penjual.</p></div><Link className="button" href="/store">Lihat kedai</Link></div>
        <ProductGrid products={products} />
      </section>
    </>
  );
}
