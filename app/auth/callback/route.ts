import { NextResponse } from "next/server";

import { createServerSupabase } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const url = new URL(request.url);

  const code = url.searchParams.get("code");

  let next = url.searchParams.get("next") || "/";

  // Elakkan open redirect.
  if (
    !next.startsWith("/") ||
    next.startsWith("//")
  ) {
    next = "/";
  }

  // Google/Supabase tidak memulangkan authorization code.
  if (!code) {
    return NextResponse.redirect(
      new URL(
        "/login?error=oauth_callback",
        url.origin,
      ),
    );
  }

  const supabase =
    await createServerSupabase();

  // createServerSupabase() dalam project kita boleh
  // mengembalikan null jika Supabase belum dikonfigurasi.
  if (!supabase) {
    console.error(
      "Supabase server client is not configured.",
    );

    return NextResponse.redirect(
      new URL(
        "/login?error=supabase_not_configured",
        url.origin,
      ),
    );
  }

  const { error } =
    await supabase.auth.exchangeCodeForSession(
      code,
    );

  if (error) {
    console.error(
      "Google OAuth code exchange failed:",
      error,
    );

    return NextResponse.redirect(
      new URL(
        "/login?error=oauth_exchange",
        url.origin,
      ),
    );
  }

  // Local development.
  if (
    process.env.NODE_ENV ===
    "development"
  ) {
    return NextResponse.redirect(
      `${url.origin}${next}`,
    );
  }

  // Production / Vercel / reverse proxy.
  const forwardedHost =
    request.headers.get(
      "x-forwarded-host",
    );

  const forwardedProto =
    request.headers.get(
      "x-forwarded-proto",
    ) || "https";

  if (forwardedHost) {
    return NextResponse.redirect(
      `${forwardedProto}://${forwardedHost}${next}`,
    );
  }

  return NextResponse.redirect(
    `${url.origin}${next}`,
  );
}