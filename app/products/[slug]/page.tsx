import { notFound } from "next/navigation";
import Link from "next/link";
import { AddToCartButton, LikeButton } from "@/components/products/product-actions";
import { ProductGrid } from "@/components/products/product-grid";
import { getProductBySlug, getProducts } from "@/lib/queries/products";
import { formatCurrency } from "@/lib/utils";

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const related = (await getProducts({ brandSlug: product.brand?.slug, limit: 5 }))
    .filter((item) => item.id !== product.id)
    .slice(0, 4);

  return (
    <div className="page">
      <div className="two-column">
        <section className="panel" style={{ padding: 0, overflow: "hidden" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={product.thumbnail_url || "/images/products/placeholder.svg"} alt={product.name} style={{ width: "100%", aspectRatio: "1 / 1", objectFit: "cover" }} />
        </section>
        <section className="panel">
          <div className="product-meta">
            {product.category?.name} · <Link href={`/brand/${product.brand?.slug}`}>{product.brand?.name}</Link>
          </div>
          <h1 style={{ fontSize: "clamp(32px, 5vw, 58px)", letterSpacing: "-.05em", margin: "12px 0" }}>{product.name}</h1>
          <div className="product-price" style={{ fontSize: 30 }}>{formatCurrency(product.price_cents)}</div>
          <p style={{ color: "var(--muted)", lineHeight: 1.75 }}>{product.description}</p>
          <div className="product-owner-box">
            <span>Jenama</span>
            <strong>{product.brand?.name}</strong>
            <small>{product.organization?.legal_name}</small>
            <Link href={`/store/${product.store?.slug}`}>{product.store?.name}</Link>
          </div>
          <p><strong>Stok:</strong> {product.stock_quantity > 0 ? `${product.stock_quantity} unit` : "Habis"}</p>
          <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
            <AddToCartButton productId={product.id} />
            <div style={{ position: "relative", width: 42 }}><LikeButton productId={product.id} /></div>
          </div>
        </section>
      </div>
      <section style={{ marginTop: 38 }}>
        <div className="section-heading"><div><h2>Produk daripada jenama sama</h2><p>Pilihan lain daripada {product.brand?.name}.</p></div></div>
        <ProductGrid products={related} />
      </section>
    </div>
  );
}
