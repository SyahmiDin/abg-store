"use client";

import { useCallback, useEffect, useState } from "react";

export function CartCount() {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/cart", { cache: "no-store" });
      if (!response.ok) return setCount(0);
      const data = await response.json();
      setCount(data.items?.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0) ?? 0);
    } catch {
      setCount(0);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void refresh());
    window.addEventListener("cart:updated", refresh);
    return () => window.removeEventListener("cart:updated", refresh);
  }, [refresh]);

  return count > 0 ? <span className="cart-badge">{count > 99 ? "99+" : count}</span> : null;
}
