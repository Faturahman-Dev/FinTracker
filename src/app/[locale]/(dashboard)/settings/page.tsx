import React from "react";
import { SettingsClient } from "@/components/settings/settings-client";
import { ErrorBanner } from "@/components/ui/primitives";
import { normalizeLocale } from "@/lib/i18n/config";
import { fetchWorkspaceMembersAndInvites } from "@/services/ledger";
import { requireWorkspaceContext } from "@/services/workspace-context";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const authRes = await requireWorkspaceContext(locale);
  if (authRes.envError !== null) return null;

  const { userId, userEmail, profile, activeWorkspace } = authRes.ctx;
  const membersRes = await fetchWorkspaceMembersAndInvites(activeWorkspace.id);
  if (membersRes.error) {
    return <ErrorBanner message={membersRes.error} />;
  }

  return (
    <SettingsClient
      locale={locale}
      userId={userId}
      userEmail={userEmail}
      profile={profile}
      workspace={activeWorkspace}
      members={membersRes.members}
      invitations={membersRes.invitations}
    />
  );
}
