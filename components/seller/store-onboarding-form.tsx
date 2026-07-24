"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { slugify } from "@/lib/utils";

export function StoreOnboardingForm() {
  const router = useRouter();
  const [form, setForm] = useState({
    legal_name: "",
    registration_number: "",
    organization_slug: "",
    brand_name: "",
    brand_slug: "",
    store_name: "",
    store_slug: "",
    description: "",
    logo_url: "",
    banner_url: "",
  });
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string) {
    setForm((current) => {
      const next = { ...current, [key]: value };
      if (key === "legal_name" && !current.organization_slug) next.organization_slug = slugify(value);
      if (key === "brand_name" && !current.brand_slug) next.brand_slug = slugify(value);
      if (key === "store_name" && !current.store_slug) next.store_slug = slugify(value);
      return next;
    });
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    const response = await fetch("/api/stores", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        registration_number: form.registration_number || null,
        description: form.description || null,
        logo_url: form.logo_url || null,
        banner_url: form.banner_url || null,
      }),
    });

    const data = await response.json();
    setLoading(false);
    if (!response.ok) return setError(data.error || "Permohonan gagal dihantar.");
    router.refresh();
  }

  return (
    <form className="form panel" onSubmit={submit}>
      <div>
        <h2 style={{ margin: 0 }}>Daftar syarikat, jenama dan kedai</h2>
        <p style={{ color: "var(--muted)", lineHeight: 1.6 }}>
          Setiap syarikat boleh mempunyai banyak jenama dan kedai. Kedai pertama akan menunggu kelulusan admin.
        </p>
      </div>

      <div className="form-row">
        <div className="field">
          <label>Nama sah syarikat</label>
          <input value={form.legal_name} onChange={(event) => update("legal_name", event.target.value)} placeholder="Al Bayan Global Sdn. Bhd." required />
        </div>
        <div className="field">
          <label>Nombor pendaftaran</label>
          <input value={form.registration_number} onChange={(event) => update("registration_number", event.target.value)} placeholder="Pilihan" />
        </div>
      </div>

      <div className="field">
        <label>Slug syarikat</label>
        <input value={form.organization_slug} onChange={(event) => update("organization_slug", slugify(event.target.value))} required />
      </div>

      <div className="form-row">
        <div className="field">
          <label>Nama jenama</label>
          <input value={form.brand_name} onChange={(event) => update("brand_name", event.target.value)} placeholder="Al Bayan Global" required />
        </div>
        <div className="field">
          <label>Slug jenama</label>
          <input value={form.brand_slug} onChange={(event) => update("brand_slug", slugify(event.target.value))} required />
        </div>
      </div>

      <div className="form-row">
        <div className="field">
          <label>Nama kedai</label>
          <input value={form.store_name} onChange={(event) => update("store_name", event.target.value)} placeholder="Al Bayan Global Official Store" required />
        </div>
        <div className="field">
          <label>Slug kedai</label>
          <input value={form.store_slug} onChange={(event) => update("store_slug", slugify(event.target.value))} required />
        </div>
      </div>

      <div className="field">
        <label>Penerangan</label>
        <textarea value={form.description} onChange={(event) => update("description", event.target.value)} />
      </div>

      <div className="form-row">
        <div className="field">
          <label>URL logo</label>
          <input value={form.logo_url} onChange={(event) => update("logo_url", event.target.value)} placeholder="/images/brands/logo.svg" />
        </div>
        <div className="field">
          <label>URL banner</label>
          <input value={form.banner_url} onChange={(event) => update("banner_url", event.target.value)} placeholder="/images/brands/banner.svg" />
        </div>
      </div>

      {error && <div className="form-status error">{error}</div>}
      <button className="button button-primary" disabled={loading}>
        {loading ? "Menghantar" : "Hantar permohonan"}
      </button>
    </form>
  );
}
