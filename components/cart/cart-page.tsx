"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { CartLine } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";

export function CartPageClient() {
  const [items, setItems] = useState<CartLine[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const response = await fetch("/api/cart", { cache: "no-store" });
    if (response.status === 401) {
      window.location.href = "/login?next=/cart";
      return;
    }
    const data = await response.json();
    if (!response.ok) setError(data.error || "Troli gagal dimuatkan.");
    else setItems(data.items ?? []);
    setLoading(false);
  }, []);

  useEffect(() => { queueMicrotask(() => void load()); }, [load]);

  async function change(productId: string, quantity: number) {
    if (quantity < 1) return remove(productId);
    setItems((current) => current.map((item) => item.product_id === productId ? { ...item, quantity } : item));
    const response = await fetch(`/api/cart/items/${productId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quantity }),
    });
    if (!response.ok) await load();
    window.dispatchEvent(new Event("cart:updated"));
  }

  async function remove(productId: string) {
    setItems((current) => current.filter((item) => item.product_id !== productId));
    const response = await fetch(`/api/cart/items/${productId}`, { method: "DELETE" });
    if (!response.ok) await load();
    window.dispatchEvent(new Event("cart:updated"));
  }

  const subtotal = useMemo(
    () => items.reduce((sum, item) => sum + item.product.price_cents * item.quantity, 0),
    [items],
  );

  const groupedItems = useMemo(() => {
    const groups = new Map<string, { legalName: string; brands: Set<string>; items: CartLine[] }>();
    for (const item of items) {
      const key = item.product.organization_id || "unknown";
      const group = groups.get(key) ?? {
        legalName: item.product.organization?.legal_name ?? "Penjual",
        brands: new Set<string>(),
        items: [],
      };
      if (item.product.brand?.name) group.brands.add(item.product.brand.name);
      group.items.push(item);
      groups.set(key, group);
    }
    return [...groups.entries()];
  }, [items]);

  if (loading) return <div className="skeleton" style={{ minHeight: 300, borderRadius: 18 }} />;
  if (error) return <div className="empty-state">{error}</div>;
  if (!items.length) {
    return (
      <div className="empty-state">
        <h2>Troli masih kosong</h2>
        <p>Tambah produk daripada katalog untuk memulakan pesanan.</p>
        <Link className="button button-primary" href="/">Lihat produk</Link>
      </div>
    );
  }

  return (
    <div className="two-column">
      <div className="cart-list">
        {groupedItems.map(([organizationId, group]) => (
          <section className="cart-seller-group" key={organizationId}>
            <div className="cart-seller-heading">
              <div>
                <span className="workspace-label">Syarikat penjual</span>
                <h2>{group.legalName}</h2>
                <p>{[...group.brands].join(", ")}</p>
              </div>
              <strong>{formatCurrency(group.items.reduce((sum, item) => sum + item.product.price_cents * item.quantity, 0))}</strong>
            </div>

            {group.items.map((item) => (
              <article className="cart-line" key={item.product_id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.product.thumbnail_url || "/images/products/placeholder.svg"} alt={item.product.name} />
                <div>
                  <h3 style={{ margin: "0 0 8px" }}>{item.product.name}</h3>
                  <div className="product-meta">{item.product.brand?.name} · {item.product.store?.name}</div>
                  <div className="product-price" style={{ marginTop: 8 }}>{formatCurrency(item.product.price_cents)}</div>
                </div>
                <div style={{ display: "grid", gap: 10, justifyItems: "end" }}>
                  <div className="quantity">
                    <button onClick={() => change(item.product_id, item.quantity - 1)} aria-label="Kurangkan kuantiti"><Minus size={15} /></button>
                    <span>{item.quantity}</span>
                    <button onClick={() => change(item.product_id, item.quantity + 1)} aria-label="Tambah kuantiti"><Plus size={15} /></button>
                  </div>
                  <button className="button button-small button-danger" onClick={() => remove(item.product_id)}><Trash2 size={14} />Buang</button>
                </div>
              </article>
            ))}
          </section>
        ))}
      </div>

      <aside className="panel order-summary">
        <h2>Ringkasan pesanan</h2>
        <div className="summary-row"><span>Syarikat penjual</span><strong>{groupedItems.length}</strong></div>
        <div className="summary-row"><span>Jumlah produk</span><strong>{items.reduce((sum, item) => sum + item.quantity, 0)}</strong></div>
        <div className="summary-row"><span>Subtotal</span><strong>{formatCurrency(subtotal)}</strong></div>
        <div className="summary-row"><span>Penghantaran</span><span>Dikira semasa checkout</span></div>
        <div className="summary-row total"><span>Jumlah</span><span>{formatCurrency(subtotal)}</span></div>
        <Link className="button button-primary" href="/checkout" style={{ width: "100%", marginTop: 16 }}>Teruskan pembayaran</Link>
        <p className="field-hint">Bayaran dibuat sekali melalui CHIP. Sistem memecahkan pesanan secara dalaman mengikut syarikat penjual.</p>
      </aside>
    </div>
  );
}
