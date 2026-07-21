import type { Product } from "@/lib/types";
import { ProductCard } from "@/components/products/product-card";

export function ProductGrid({ products }: { products: Product[] }) {
  if (!products.length) return <div className="empty-state">Tiada produk ditemui untuk pilihan ini.</div>;
  return <div className="product-grid">{products.map((product) => <ProductCard key={product.id} product={product} />)}</div>;
}
