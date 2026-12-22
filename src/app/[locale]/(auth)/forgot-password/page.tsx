import React from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { SetupNotice } from "@/components/layout/setup-notice";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";

export default async function ForgotPasswordPage({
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
      currentSubpath="/forgot-password"
      title={t.auth.forgotTitle}
      subtitle={t.auth.forgotSubtitle}
    >
      <ForgotPasswordForm locale={locale} />
    </AuthShell>
  );
}
