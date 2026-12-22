import React from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/login-form";
import { SetupNotice } from "@/components/layout/setup-notice";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";

export default async function LoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; reset?: string }>;
}) {
  const [{ locale: rawLocale }, sp] = await Promise.all([params, searchParams]);
  const locale = normalizeLocale(rawLocale);
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return <SetupNotice locale={locale} message={env.error ?? ""} />;
  }

  const t = getDictionary(locale);
  return (
    <AuthShell
      locale={locale}
      currentSubpath="/login"
      title={t.auth.loginTitle}
      subtitle={t.auth.loginSubtitle}
    >
      <LoginForm
        locale={locale}
        nextPath={sp.next}
        resetSuccess={sp.reset === "1"}
      />
    </AuthShell>
  );
}
