"use client";

import { useState } from "react";
import type { Profile } from "@/lib/types";

export function ProfileForm({ profile, email }: { profile: Profile | null; email: string | null }) {
  const [form, setForm] = useState({
    full_name: profile?.full_name ?? "",
    username: profile?.username ?? "",
    phone: profile?.phone ?? "",
    bio: profile?.bio ?? "",
    avatar_url: profile?.avatar_url ?? "",
  });
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function update(key: keyof typeof form, value: string) { setForm((current) => ({ ...current, [key]: value })); }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true); setError(null); setStatus(null);
    const response = await fetch("/api/profile", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    const data = await response.json();
    setLoading(false);
    if (!response.ok) return setError(data.error || "Profil gagal disimpan.");
    setStatus("Profil berjaya dikemas kini.");
  }

  return (
    <form className="form panel" onSubmit={submit}>
      <div className="form-row">
        <div className="field"><label>Email</label><input value={email ?? ""} disabled /></div>
        <div className="field"><label>Peranan</label><input value={profile?.role ?? "buyer"} disabled /></div>
      </div>
      <div className="form-row">
        <div className="field"><label htmlFor="full_name">Nama penuh</label><input id="full_name" value={form.full_name} onChange={(e) => update("full_name", e.target.value)} required /></div>
        <div className="field"><label htmlFor="username">Nama pengguna</label><input id="username" value={form.username} onChange={(e) => update("username", e.target.value)} /></div>
      </div>
      <div className="field"><label htmlFor="phone">Nombor telefon</label><input id="phone" value={form.phone} onChange={(e) => update("phone", e.target.value)} /></div>
      <div className="field"><label htmlFor="avatar_url">URL gambar profil</label><input id="avatar_url" type="url" value={form.avatar_url} onChange={(e) => update("avatar_url", e.target.value)} /></div>
      <div className="field"><label htmlFor="bio">Penerangan</label><textarea id="bio" value={form.bio} onChange={(e) => update("bio", e.target.value)} /></div>
      {error && <div className="form-status error">{error}</div>}
      {status && <div className="form-status">{status}</div>}
      <button className="button button-primary" type="submit" disabled={loading}>{loading ? "Menyimpan" : "Simpan profil"}</button>
    </form>
  );
}
