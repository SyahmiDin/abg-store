"use client";

import { Heart, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function AddToCartButton({ productId, compact = false }: { productId: string; compact?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [added, setAdded] = useState(false);
  const router = useRouter();

  async function add() {
    setLoading(true);
    try {
      const response = await fetch("/api/cart/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, quantity: 1 }),
      });

      if (response.status === 401) {
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!response.ok) throw new Error("Gagal menambah produk.");

      setAdded(true);
      window.dispatchEvent(new Event("cart:updated"));
      window.setTimeout(() => setAdded(false), 1600);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button type="button" className="button button-primary" onClick={add} disabled={loading}>
      <ShoppingCart size={17} />
      {!compact && (loading ? "Menambah" : added ? "Ditambah" : "Tambah ke troli")}
    </button>
  );
}

export function LikeButton({ productId, initialLiked = false }: { productId: string; initialLiked?: boolean }) {
  const [liked, setLiked] = useState(initialLiked);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function toggle() {
    if (loading) return;
    const previous = liked;
    setLiked(!liked);
    setLoading(true);

    try {
      const response = await fetch(`/api/likes/${productId}`, { method: previous ? "DELETE" : "POST" });
      if (response.status === 401) {
        setLiked(previous);
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
        return;
      }
      if (!response.ok) throw new Error("Gagal menyimpan pilihan.");
    } catch {
      setLiked(previous);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button type="button" className={`product-like ${liked ? "active" : ""}`} onClick={toggle} aria-label={liked ? "Buang daripada suka" : "Suka produk"} disabled={loading}>
      <Heart size={18} fill={liked ? "currentColor" : "none"} />
    </button>
  );
}
