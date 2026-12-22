import { NextResponse } from "next/server";
import { DEFAULT_LOCALE } from "@/lib/i18n/config";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? `/${DEFAULT_LOCALE}/dashboard`;
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : `/${DEFAULT_LOCALE}/dashboard`;

  const env = getSupabaseEnvStatus();
  if (code && env.configured) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${safeNext}`);
    }
  }

  return NextResponse.redirect(`${origin}/${DEFAULT_LOCALE}/login?error=auth_callback`);
}
