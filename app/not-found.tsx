import Link from "next/link";

export default function NotFound() {
  return <div className="page"><div className="empty-state"><h1>Halaman tidak ditemui</h1><p>Kandungan yang diminta mungkin telah dipindahkan atau dipadam.</p><Link className="button button-primary" href="/">Kembali ke utama</Link></div></div>;
}
