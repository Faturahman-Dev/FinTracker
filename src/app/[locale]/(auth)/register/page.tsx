import React from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/register-form";
import { SetupNotice } from "@/components/layout/setup-notice";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return <SetupNotice locale={locale} message={env.error ?? ""} />;
  }

  const t = getDictionary(locale);
  return (
    <AuthShell
      locale={locale}
      currentSubpath="/register"
      title={t.auth.registerTitle}
      subtitle={t.auth.registerSubtitle}
    >
      <RegisterForm locale={locale} />
    </AuthShell>
  );
}
