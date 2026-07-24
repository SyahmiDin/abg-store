import Link from "next/link";
import type { Product } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { AddToCartButton, LikeButton } from "@/components/products/product-actions";

export function ProductCard({ product }: { product: Product }) {
  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <Link href={`/products/${product.slug}`} aria-label={product.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="product-image" src={product.thumbnail_url || "/images/products/placeholder.svg"} alt={product.name} loading="lazy" />
        </Link>
        <LikeButton productId={product.id} initialLiked={Boolean(product.liked)} />
      </div>
      <div className="product-body">
        <div className="product-meta">
          {product.category?.name ?? "Produk"} · {product.brand?.name ?? product.store?.name ?? "Jenama"}
        </div>
        <Link href={`/products/${product.slug}`}><h3 className="product-name">{product.name}</h3></Link>
        <div className="product-price">{formatCurrency(product.price_cents)}</div>
        <div className="product-actions">
          <AddToCartButton productId={product.id} />
          <Link className="icon-button" href={`/brand/${product.brand?.slug ?? ""}`} aria-label="Lihat jenama">›</Link>
        </div>
      </div>
    </article>
  );
}
