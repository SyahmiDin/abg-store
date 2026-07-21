"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createBrowserSupabase } from "@/lib/supabase/browser";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/profile";
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const supabase = createBrowserSupabase();
    if (!supabase) return setError("Sambungan Supabase belum dikonfigurasi.");

    setLoading(true);
    setError(null);
    setStatus(null);

    const result = mode === "login"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password, options: { data: { full_name: fullName } } });

    setLoading(false);
    if (result.error) return setError(result.error.message);

    if (mode === "signup" && !result.data.session) {
      setStatus("Akaun dicipta. Sila semak email untuk pengesahan sebelum log masuk.");
      return;
    }

    router.push(next);
    router.refresh();
  }

  async function googleLogin() {
    const supabase = createBrowserSupabase();
    if (!supabase) return setError("Sambungan Supabase belum dikonfigurasi.");

    setLoading(true);
    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (error) {
      setError(error.message);
      setLoading(false);
    }
  }

  return (
    <div className="auth-card">
      <h1>{mode === "login" ? "Log masuk" : "Cipta akaun"}</h1>
      <p>Gunakan email atau akaun Google untuk mengakses troli, produk disukai dan profil anda.</p>
      <button className="button" style={{ width: "100%" }} type="button" onClick={googleLogin} disabled={loading}>Teruskan dengan Google</button>
      <div className="auth-divider">atau</div>
      <form className="form" onSubmit={submit}>
        {mode === "signup" && <div className="field"><label htmlFor="fullName">Nama penuh</label><input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} /></div>}
        <div className="field"><label htmlFor="email">Email</label><input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></div>
        <div className="field"><label htmlFor="password">Kata laluan</label><input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={mode === "login" ? "current-password" : "new-password"} /><span className="field-hint">Sekurang-kurangnya 8 aksara.</span></div>
        {error && <div className="form-status error">{error}</div>}
        {status && <div className="form-status">{status}</div>}
        <button className="button button-primary" type="submit" disabled={loading}>{loading ? "Memproses" : mode === "login" ? "Log masuk" : "Daftar"}</button>
      </form>
      <button className="button" style={{ width: "100%", marginTop: 12 }} type="button" onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(null); setStatus(null); }}>
        {mode === "login" ? "Belum ada akaun? Daftar" : "Sudah ada akaun? Log masuk"}
      </button>
    </div>
  );
}
