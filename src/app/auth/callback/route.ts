import { NextResponse } from "next/server";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

function resolveOrigin(request: Request): string {
  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProto = request.headers.get("x-forwarded-proto") ?? "https";
  if (forwardedHost) {
    return `${forwardedProto}://${forwardedHost}`;
  }
  return new URL(request.url).origin;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = resolveOrigin(request);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? `/${DEFAULT_LOCALE}/dashboard`;
  const safeNext =
    next.startsWith("/") && !next.startsWith("//")
      ? next
      : `/${DEFAULT_LOCALE}/dashboard`;

  const env = getSupabaseEnvStatus();
  if (code && env.configured) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(
    `${origin}/${DEFAULT_LOCALE}/login?error=auth_callback`
  );
}
