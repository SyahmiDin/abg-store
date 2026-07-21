import Link from "next/link";
import { requireViewer } from "@/lib/auth";
import { ProfileForm } from "@/components/profile/profile-form";
import { SignOutButton } from "@/components/auth/sign-out-button";

export default async function ProfilePage() {
  const viewer = await requireViewer("/profile");
  return (
    <div className="page">
      <div className="page-heading"><div><h1>Profil saya</h1><p>Kemas kini maklumat akaun dan akses panel mengikut peranan.</p></div><SignOutButton /></div>
      <div className="two-column">
        <ProfileForm profile={viewer.profile} email={viewer.email} />
        <aside className="panel"><h2>Akses akaun</h2><p style={{ color: "var(--muted)", lineHeight: 1.7 }}>Pembeli boleh menggunakan troli dan senarai suka. Penjual mengurus kedai dan produk. Admin mengurus kelulusan serta peranan.</p><div className="form"><Link className="button" href="/likes">Produk disukai</Link><Link className="button" href="/cart">Troli saya</Link><Link className="button button-primary" href={viewer.profile?.role === "admin" ? "/admin" : "/seller"}>{viewer.profile?.role === "admin" ? "Buka panel admin" : "Buka panel penjual"}</Link></div></aside>
      </div>
    </div>
  );
}
