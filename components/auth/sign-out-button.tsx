"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return <button className="button button-danger" type="button" onClick={signOut} disabled={loading}><LogOut size={17} />{loading ? "Keluar" : "Log keluar"}</button>;
}
