import Link from "next/link";

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <h3>Al Bayan Commerce</h3>
          <p>Platform jual beli yang menyokong banyak syarikat, jenama, kedai dan kategori produk.</p>
        </div>
        <div>
          <h3>Platform</h3>
          <div className="footer-links">
            <Link href="/brands">Jenama</Link>
            <Link href="/store">Kedai</Link>
            <Link href="/cart">Troli</Link>
            <Link href="/profile">Profil</Link>
          </div>
        </div>
        <div>
          <h3>Penjual</h3>
          <div className="footer-links">
            <Link href="/seller">Panel Penjual</Link>
            <Link href="/seller/products/new">Tambah Produk</Link>
            <Link href="/admin">Pentadbiran</Link>
          </div>
        </div>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} Al Bayan Commerce. Hak cipta terpelihara.</div>
    </footer>
  );
}
