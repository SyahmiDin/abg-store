import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/products/product-grid";
import { getProducts } from "@/lib/queries/products";
import { getStoreBySlug } from "@/lib/queries/stores";

export default async function StorePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const store = await getStoreBySlug(slug);
  if (!store) notFound();
  const products = await getProducts({ storeSlug: slug, limit: 100 });

  return (
    <div className="page">
      <section
        className="store-banner"
        style={store.banner_url ? {
          backgroundImage: `linear-gradient(110deg, rgba(31,19,69,.9), rgba(65,41,134,.58)), url(${store.banner_url})`,
        } : undefined}
      >
        <div>
          <span className="banner-eyebrow">
            <Link href={`/brand/${store.brand?.slug}`}>{store.brand?.name}</Link> · {store.organization?.legal_name}
          </span>
          <h1>{store.name}</h1>
          <p style={{ maxWidth: 680, lineHeight: 1.7 }}>{store.description}</p>
        </div>
      </section>
      <section style={{ marginTop: 34 }}>
        <div className="section-heading"><div><h2>Produk kedai</h2><p>{products.length} produk aktif.</p></div></div>
        <ProductGrid products={products} />
      </section>
    </div>
  );
}
