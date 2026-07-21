"use client";

import { useEffect } from "react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="page">
      <div className="empty-state">
        <h1>Sesuatu tidak berjalan seperti dijangka</h1>
        <p>Sila cuba semula. Jika masalah berterusan, semak log pelayan menggunakan ID ralat.</p>
        {error.digest && <p className="field-hint">ID ralat: {error.digest}</p>}
        <button className="button button-primary" onClick={reset}>Cuba semula</button>
      </div>
    </div>
  );
}
