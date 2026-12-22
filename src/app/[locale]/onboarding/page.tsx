import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { OnboardingClient } from "@/components/auth/onboarding-client";
import { SetupNotice } from "@/components/layout/setup-notice";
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
    <div className="min-h-dvh bg-[#F6F5F0] py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 font-bold text-[#17191C] text-lg">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#115E3F] text-white text-sm font-bold">
              FT
            </span>
            {t.appName}
          </span>
          <Link
            href={`/${otherLocale}/onboarding`}
            className="inline-flex min-h-10 items-center rounded-lg border border-[#DFDDD4] bg-white px-3 text-xs font-semibold text-[#17191C]"
          >
            {otherLocale.toUpperCase()}
          </Link>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191C]">
            {t.onboarding.title}
          </h1>
          <p className="mt-1.5 text-sm text-[#4E535C]">{t.onboarding.subtitle}</p>
        </div>

        <OnboardingClient locale={locale} pendingInvites={pendingInvites} />
      </div>
    </div>
  );
}
