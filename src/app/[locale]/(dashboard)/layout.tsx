import React from "react";
import { AppShell } from "@/components/layout/app-shell";
import { SetupNotice } from "@/components/layout/setup-notice";
import { normalizeLocale } from "@/lib/i18n/config";
import { requireWorkspaceContext } from "@/services/workspace-context";

export default async function DashboardGroupLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const result = await requireWorkspaceContext(locale);

  if (result.envError !== null) {
    return <SetupNotice locale={locale} message={result.envError} />;
  }

  return (
    <AppShell
      locale={locale}
      userEmail={result.ctx.userEmail}
      userFullName={result.ctx.profile?.full_name ?? ""}
      workspaces={result.ctx.workspaces}
      activeWorkspace={result.ctx.activeWorkspace}
    >
      {children}
    </AppShell>
  );
}
