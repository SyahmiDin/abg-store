"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function StoreModeration({ storeId }: { storeId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  async function update(status: "active" | "rejected") {
    setLoading(status);
    await fetch(`/api/admin/stores/${storeId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    router.refresh();
    setLoading(null);
  }

  return (
    <div style={{ display: "flex", gap: 8 }}>
      <button className="button button-small button-primary" onClick={() => update("active")} disabled={Boolean(loading)}>
        {loading === "active" ? "Meluluskan" : "Lulus"}
      </button>
      <button className="button button-small button-danger" onClick={() => update("rejected")} disabled={Boolean(loading)}>
        {loading === "rejected" ? "Menolak" : "Tolak"}
      </button>
    </div>
  );
}
