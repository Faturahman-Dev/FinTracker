import React from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { InviteAcceptClient } from "@/components/auth/invite-accept-client";
import { SetupNotice } from "@/components/layout/setup-notice";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { MemberRole, WorkspaceType } from "@/types/database";

export default async function InvitePage({
  params,
}: {
  params: Promise<{ locale: string; token: string }>;
}) {
  const { locale: rawLocale, token } = await params;
  const locale = normalizeLocale(rawLocale);
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return <SetupNotice locale={locale} message={env.error ?? ""} />;
  }

  const t = getDictionary(locale);
  const supabase = await createClient();
  const [userRes, invRes] = await Promise.all([
    supabase.auth.getUser(),
    supabase.rpc("get_invitation_by_token", { p_token: token }),
  ]);

  const rows = (invRes.data ?? []) as Array<{
    workspace_name: string;
    workspace_type: WorkspaceType;
    email: string;
    role: MemberRole;
    status: string;
  }>;
  const preview = rows[0] ?? null;

  return (
    <AuthShell
      locale={locale}
      currentSubpath={`/invite/${token}`}
      title={t.invite.title}
      subtitle={t.tagline}
    >
      <InviteAcceptClient
        locale={locale}
        token={token}
        preview={preview}
        currentUserEmail={userRes.data.user?.email ?? null}
      />
    </AuthShell>
  );
}
