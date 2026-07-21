"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteProductButton({ productId }: { productId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  async function archive() {
    if (!window.confirm("Arkibkan produk ini?")) return;
    setLoading(true);
    await fetch(`/api/products/${productId}`, { method: "DELETE" });
    router.refresh();
    setLoading(false);
  }
  return <button className="button button-small button-danger" onClick={archive} disabled={loading}>{loading ? "Mengarkib" : "Arkib"}</button>;
}
