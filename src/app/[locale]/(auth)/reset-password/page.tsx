import React from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { SetupNotice } from "@/components/layout/setup-notice";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";

export default async function ResetPasswordPage({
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
      currentSubpath="/reset-password"
      title={t.auth.resetTitle}
      subtitle={t.auth.resetSubtitle}
    >
      <ResetPasswordForm locale={locale} />
    </AuthShell>
  );
}
