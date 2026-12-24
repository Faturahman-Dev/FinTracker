import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OnboardingClient } from "@/components/auth/onboarding-client";
import { SetupNotice } from "@/components/layout/setup-notice";
import { BrandLogo } from "@/components/ui/brand-logo";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { fetchMyPendingInvitations } from "@/services/ledger";
import { getAuthAndWorkspaces } from "@/services/workspace-context";

export default async function OnboardingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const state = await getAuthAndWorkspaces(locale);

  if (state.envError) {
    return <SetupNotice locale={locale} message={state.envError} />;
  }

  if (state.workspaces.length > 0) {
    redirect(`/${locale}/dashboard`);
  }

  const pendingInvites = await fetchMyPendingInvitations();
  const t = getDictionary(locale);
  const otherLocale = locale === "id" ? "en" : "id";

  return (
    <div className="min-h-dvh ft-midnight-backdrop py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <Link
            href={`/${otherLocale}/onboarding`}
            className="ft-btn inline-flex min-h-10 items-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-3 text-xs font-semibold text-[var(--ft-ink-soft)] hover:border-[var(--ft-transfer)]"
          >
            {otherLocale.toUpperCase()}
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ft-ink)]">
            {t.onboarding.title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--ft-ink-muted)]">{t.onboarding.subtitle}</p>
        </div>

        <OnboardingClient locale={locale} pendingInvites={pendingInvites} />
      </div>
    </div>
  );
}
