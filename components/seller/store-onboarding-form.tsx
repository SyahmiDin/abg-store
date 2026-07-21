"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { slugify } from "@/lib/utils";

export function StoreOnboardingForm() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", slug: "", description: "", logo_url: "", banner_url: "" });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [key]: value, ...(key === "name" && !current.slug ? { slug: slugify(value) } : {}) }));
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setLoading(true); setError(null);
    const response = await fetch("/api/stores", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await response.json(); setLoading(false);
    if (!response.ok) return setError(data.error || "Permohonan gagal dihantar.");
    router.refresh();
  }

  return (
    <form className="form panel" onSubmit={submit}>
      <h2 style={{ margin: 0 }}>Permohonan kedai penjual</h2>
      <p style={{ color: "var(--muted)", marginTop: -6 }}>Kedai akan berstatus menunggu sehingga disemak oleh admin.</p>
      <div className="form-row"><div className="field"><label>Nama kedai</label><input value={form.name} onChange={(e) => update("name", e.target.value)} required /></div><div className="field"><label>Slug URL</label><input value={form.slug} onChange={(e) => update("slug", slugify(e.target.value))} required /></div></div>
      <div className="field"><label>Penerangan</label><textarea value={form.description} onChange={(e) => update("description", e.target.value)} /></div>
      <div className="form-row"><div className="field"><label>URL logo</label><input type="url" value={form.logo_url} onChange={(e) => update("logo_url", e.target.value)} /></div><div className="field"><label>URL banner</label><input type="url" value={form.banner_url} onChange={(e) => update("banner_url", e.target.value)} /></div></div>
      {error && <div className="form-status error">{error}</div>}
      <button className="button button-primary" disabled={loading}>{loading ? "Menghantar" : "Hantar permohonan"}</button>
    </form>
  );
}
