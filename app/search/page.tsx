import Link from "next/link";
import { ProductGrid } from "@/components/products/product-grid";
import { getProducts } from "@/lib/queries/products";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string }> }) {
  const params = await searchParams;
  const products = await getProducts({ q: params.q, category: params.category, limit: 100 });
  const title = params.q ? `Hasil carian untuk “${params.q}”` : params.category === "book" ? "Semua buku" : params.category === "food" ? "Semua makanan" : "Semua produk";

  return (
    <div className="page">
      <div className="page-heading">
        <div><h1>{title}</h1><p>{products.length} produk ditemui.</p></div>
        <div className="category-strip"><Link className={`chip ${!params.category ? "active" : ""}`} href="/search">Semua</Link><Link className={`chip ${params.category === "book" ? "active" : ""}`} href="/search?category=book">Buku</Link><Link className={`chip ${params.category === "food" ? "active" : ""}`} href="/search?category=food">Makanan</Link></div>
      </div>
      <ProductGrid products={products} />
    </div>
  );
}
