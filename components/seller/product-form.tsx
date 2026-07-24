"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Category, Product, Store } from "@/lib/types";
import { slugify } from "@/lib/utils";

export function ProductForm({
  stores,
  categories,
  product,
}: {
  stores: Store[];
  categories: Category[];
  product?: Product | null;
}) {
  const router = useRouter();
  const initialStoreId = product?.store_id ?? stores[0]?.id ?? "";
  const [form, setForm] = useState({
    name: product?.name ?? "",
    slug: product?.slug ?? "",
    description: product?.description ?? "",
    category_id: product?.category_id ?? categories[0]?.id ?? "",
    store_id: initialStoreId,
    price: product ? (product.price_cents / 100).toFixed(2) : "18.50",
    stock_quantity: String(product?.stock_quantity ?? 0),
    thumbnail_url: product?.thumbnail_url ?? "",
    status: product?.status ?? "draft",
    is_featured: Boolean(product?.is_featured),
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string | boolean) {
    setForm((current) => ({
      ...current,
      [key]: value,
      ...(key === "name" && !current.slug ? { slug: slugify(String(value)) } : {}),
    }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const payload = {
      ...form,
      price_cents: Math.round(Number(form.price) * 100),
      stock_quantity: Number(form.stock_quantity),
      description: form.description || null,
      thumbnail_url: form.thumbnail_url || null,
    };

    if (product) delete (payload as Partial<typeof payload>).store_id;

    const response = await fetch(product ? `/api/products/${product.id}` : "/api/products", {
      method: product ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await response.json();
    setLoading(false);
    if (!response.ok) return setError(data.error || "Produk gagal disimpan.");
    router.push("/seller");
    router.refresh();
  }

  const selectedStore = stores.find((store) => store.id === form.store_id);

  return (
    <form className="form panel" onSubmit={submit}>
      <div className="field">
        <label>Kedai dan jenama</label>
        {product ? (
          <div className="workspace-readonly">
            <strong>{selectedStore?.brand?.name ?? "Jenama"}</strong>
            <span>{selectedStore?.name ?? "Kedai"}</span>
            <small>{selectedStore?.organization?.legal_name}</small>
          </div>
        ) : (
          <select value={form.store_id} onChange={(event) => update("store_id", event.target.value)} required>
            {stores.map((store) => (
              <option key={store.id} value={store.id}>
                {store.organization?.legal_name} — {store.brand?.name} — {store.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="form-row">
        <div className="field">
          <label>Nama produk</label>
          <input value={form.name} onChange={(event) => update("name", event.target.value)} required />
        </div>
        <div className="field">
          <label>Slug URL</label>
          <input value={form.slug} onChange={(event) => update("slug", slugify(event.target.value))} required />
        </div>
      </div>

      <div className="field">
        <label>Penerangan</label>
        <textarea value={form.description} onChange={(event) => update("description", event.target.value)} />
      </div>

      <div className="form-row">
        <div className="field">
          <label>Kategori</label>
          <select value={form.category_id} onChange={(event) => update("category_id", event.target.value)}>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>{category.name}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Status</label>
          <select value={form.status} onChange={(event) => update("status", event.target.value)}>
            <option value="draft">Draf</option>
            <option value="active">Aktif</option>
            <option value="archived">Arkib</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label>Harga RM</label>
          <input type="number" min="0" step="0.01" value={form.price} onChange={(event) => update("price", event.target.value)} required />
        </div>
        <div className="field">
          <label>Stok</label>
          <input type="number" min="0" step="1" value={form.stock_quantity} onChange={(event) => update("stock_quantity", event.target.value)} required />
        </div>
      </div>

      <div className="field">
        <label>URL gambar produk atau path awam</label>
        <input value={form.thumbnail_url} onChange={(event) => update("thumbnail_url", event.target.value)} placeholder="/images/products/produk.svg" />
      </div>

      <label style={{ display: "flex", alignItems: "center", gap: 10, fontWeight: 700 }}>
        <input type="checkbox" checked={form.is_featured} onChange={(event) => update("is_featured", event.target.checked)} />
        Produk pilihan
      </label>

      {error && <div className="form-status error">{error}</div>}
      <button className="button button-primary" disabled={loading}>
        {loading ? "Menyimpan" : product ? "Simpan perubahan" : "Tambah produk"}
      </button>
    </form>
  );
}
