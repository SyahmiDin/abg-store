"use client";

import { CreditCard, LoaderCircle, LockKeyhole } from "lucide-react";
import { useState, type FormEvent } from "react";

type CheckoutFormProps = {
  initialName: string;
  initialPhone: string;
};

export function CheckoutForm({ initialName, initialPhone }: CheckoutFormProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    const form = new FormData(event.currentTarget);
    const payload = Object.fromEntries(form.entries());

    try {
      const response = await fetch("/api/checkout/chip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || "Pembayaran tidak dapat dimulakan.");
      if (!data.checkout_url) throw new Error("Pautan pembayaran tidak diterima.");

      window.location.assign(data.checkout_url);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Pembayaran tidak dapat dimulakan.");
      setSubmitting(false);
    }
  }

  return (
    <form className="form panel" onSubmit={submit}>
      <div>
        <h2 style={{ marginTop: 0 }}>Maklumat penghantaran</h2>
        <p className="checkout-muted">Pastikan nama, nombor telefon dan alamat adalah tepat sebelum meneruskan pembayaran.</p>
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="recipient_name">Nama penerima</label>
          <input id="recipient_name" name="recipient_name" defaultValue={initialName} required minLength={2} maxLength={100} autoComplete="name" />
        </div>
        <div className="field">
          <label htmlFor="phone">Nombor telefon</label>
          <input id="phone" name="phone" defaultValue={initialPhone} required minLength={8} maxLength={30} autoComplete="tel" inputMode="tel" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="line_1">Alamat</label>
        <input id="line_1" name="line_1" required minLength={5} maxLength={200} autoComplete="address-line1" />
      </div>
      <div className="field">
        <label htmlFor="line_2">Alamat tambahan</label>
        <input id="line_2" name="line_2" maxLength={200} autoComplete="address-line2" />
      </div>

      <div className="form-row">
        <div className="field">
          <label htmlFor="city">Bandar</label>
          <input id="city" name="city" required minLength={2} maxLength={100} autoComplete="address-level2" />
        </div>
        <div className="field">
          <label htmlFor="state">Negeri</label>
          <input id="state" name="state" required minLength={2} maxLength={100} autoComplete="address-level1" />
        </div>
      </div>

      <div className="field">
        <label htmlFor="postcode">Poskod</label>
        <input id="postcode" name="postcode" required pattern="[0-9]{5}" maxLength={5} autoComplete="postal-code" inputMode="numeric" />
      </div>

      {error ? <div className="form-status error">{error}</div> : null}

      <button className="button button-primary checkout-button" type="submit" disabled={submitting}>
        {submitting ? <LoaderCircle className="spin" size={18} /> : <CreditCard size={18} />}
        {submitting ? "Membuka CHIP..." : "Bayar dengan CHIP"}
      </button>

      <div className="checkout-security"><LockKeyhole size={16} /><span>Bayaran diproses pada halaman pembayaran selamat CHIP. Maklumat kad tidak melalui pelayan laman ini.</span></div>
    </form>
  );
}
