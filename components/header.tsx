import Link from "next/link";
import { Heart, LogIn, Search, ShoppingBag, Store, Tags, UserRound } from "lucide-react";
import { getViewer } from "@/lib/auth";
import { CartCount } from "@/components/cart/cart-count";

export async function Header() {
  const viewer = await getViewer();

  return (
    <header className="header">
      <div className="header-top">
        <Link href="/" className="brand" aria-label="Al Bayan Commerce">
          <span className="brand-mark">AB</span>
          <span className="brand-label">Al Bayan Commerce</span>
        </Link>

        <form className="search-form" action="/search">
          <input name="q" type="search" placeholder="Cari buku, makanan atau jenama" aria-label="Cari produk" />
          <button type="submit" aria-label="Cari"><Search size={18} /></button>
        </form>

        <nav className="header-actions" aria-label="Tindakan akaun">
          <Link href="/brands" className="button store-action"><Tags size={18} /><span>Jenama</span></Link>
          <Link href="/store" className="icon-button" aria-label="Semua kedai"><Store size={18} /></Link>
          <Link href="/likes" className="icon-button" aria-label="Produk disukai"><Heart size={19} /></Link>
          <Link href="/cart" className="icon-button" aria-label="Troli"><ShoppingBag size={19} /><CartCount /></Link>
          {viewer ? (
            <Link href="/profile" className="button"><UserRound size={18} /><span>Profil</span></Link>
          ) : (
            <Link href="/login" className="button button-primary"><LogIn size={18} /><span>Log masuk</span></Link>
          )}
        </nav>
      </div>
      <nav className="header-nav" aria-label="Navigasi utama">
        <Link href="/">Utama</Link>
        <Link href="/search?category=book">Buku</Link>
        <Link href="/search?category=food">Makanan</Link>
        <Link href="/brands">Semua Jenama</Link>
        <Link href="/store">Semua Kedai</Link>
        {viewer?.profile?.role === "seller" && <Link href="/seller">Panel Penjual</Link>}
        {viewer?.profile?.role === "admin" && <Link href="/admin">Panel Admin</Link>}
      </nav>
    </header>
  );
}
