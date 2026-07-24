import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductGrid } from "@/components/products/product-grid";
import { getBrandBySlug } from "@/lib/queries/brands";
import { getProducts } from "@/lib/queries/products";
import { getStores } from "@/lib/queries/stores";

export default async function BrandPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = await getBrandBySlug(slug);
  if (!brand) notFound();

  const [products, allStores] = await Promise.all([
    getProducts({ brandSlug: slug, limit: 100 }),
    getStores(),
  ]);
  const stores = allStores.filter((store) => store.brand_id === brand.id);

  return (
    <div className="page">
      <section
        className="store-banner"
        style={brand.banner_url ? {
          backgroundImage: `linear-gradient(110deg, rgba(31,19,69,.92), rgba(65,41,134,.62)), url(${brand.banner_url})`,
        } : undefined}
      >
        <div>
          <span className="banner-eyebrow">Jenama oleh {brand.organization?.legal_name}</span>
          <h1>{brand.name}</h1>
          <p style={{ maxWidth: 680, lineHeight: 1.7 }}>{brand.description}</p>
          <div className="banner-links">
            {stores.map((store) => <Link className="button" href={`/store/${store.slug}`} key={store.id}>{store.name}</Link>)}
          </div>
        </div>
      </section>

      <section style={{ marginTop: 34 }}>
        <div className="section-heading">
          <div><h2>Produk {brand.name}</h2><p>{products.length} produk aktif.</p></div>
        </div>
        <ProductGrid products={products} />
      </section>
    </div>
  );
}
