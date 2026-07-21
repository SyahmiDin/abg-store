import { redirect } from "next/navigation";
import type { AppRole, Profile, Viewer } from "@/lib/types";
import { createServerSupabase } from "@/lib/supabase/server";

export async function getViewer(): Promise<Viewer | null> {
  const supabase = await createServerSupabase();
  if (!supabase) return null;

  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    id: data.user.id,
    email: data.user.email ?? null,
    profile: (profile as Profile | null) ?? null,
  };
}

export async function requireViewer(next = "/profile") {
  const viewer = await getViewer();
  if (!viewer) redirect(`/login?next=${encodeURIComponent(next)}`);
  return viewer;
}

export async function requireRole(roles: AppRole[], next: string) {
  const viewer = await requireViewer(next);
  const role = viewer.profile?.role ?? "buyer";

  if (!roles.includes(role)) redirect("/");
  return viewer;
}

export async function getApiViewer() {
  const supabase = await createServerSupabase();
  if (!supabase) return { supabase: null, viewer: null };

  const { data } = await supabase.auth.getUser();
  if (!data.user) return { supabase, viewer: null };

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle();

  return {
    supabase,
    viewer: {
      id: data.user.id,
      email: data.user.email ?? null,
      profile: (profile as Profile | null) ?? null,
    } satisfies Viewer,
  };
}
