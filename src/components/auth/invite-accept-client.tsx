"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { acceptInvitationAction } from "@/actions/workspace";
import { Badge, Button, ErrorBanner } from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale, MemberRole, WorkspaceType } from "@/types/database";

interface InvitePreview {
  workspace_name: string;
  workspace_type: WorkspaceType;
  email: string;
  role: MemberRole;
  status: string;
}

export function InviteAcceptClient({
  locale,
  token,
  preview,
  currentUserEmail,
}: {
  locale: Locale;
  token: string;
  preview: InvitePreview | null;
  currentUserEmail: string | null;
}) {
  const t = getDictionary(locale);
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  if (!preview || preview.status !== "pending") {
    return (
      <div className="space-y-4">
        <ErrorBanner message={t.invite.invalidOrExpired} />
        <Link
          href={`/${locale}/dashboard`}
          className="inline-flex w-full min-h-11 items-center justify-center rounded-lg border border-[#9E9B90] bg-white px-4 text-sm font-medium text-[#17191C] hover:bg-[#F6F5F0]"
        >
          {t.nav.dashboard}
        </Link>
      </div>
    );
  }

  const emailMismatch =
    currentUserEmail !== null &&
    currentUserEmail.toLowerCase() !== preview.email.toLowerCase();

  function handleAccept() {
    setError(null);
    startTransition(async () => {
      const res = await acceptInvitationAction(locale, token);
      if (!res.ok) {
        setError(res.error ?? "Gagal menerima undangan.");
        return;
      }
      toast.success(t.invite.acceptedSuccess);
      router.push(`/${locale}/dashboard`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[#DFDDD4] bg-[#FAF9F5] p-4 space-y-2">
        <p className="text-sm text-[#4E535C]">{t.invite.invitedTo}</p>
        <p className="text-lg font-bold text-[#17191C]">{preview.workspace_name}</p>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Badge tone="neutral">{t.workspace.types[preview.workspace_type]}</Badge>
          <Badge tone="income">
            {t.invite.asRole} {t.workspace.roles[preview.role]}
          </Badge>
        </div>
        <p className="text-xs text-[#4E535C] pt-1">{preview.email}</p>
      </div>

      {error && <ErrorBanner message={error} />}

      {!currentUserEmail ? (
        <Link
          href={`/${locale}/login?next=${encodeURIComponent(`/${locale}/invite/${token}`)}`}
          className="inline-flex w-full min-h-11 items-center justify-center rounded-lg bg-[#115E3F] px-4 text-sm font-medium text-white hover:bg-[#0C4930]"
        >
          {t.invite.loginToAccept}
        </Link>
      ) : emailMismatch ? (
        <ErrorBanner message={t.invite.wrongEmail} />
      ) : (
        <Button className="w-full" onClick={handleAccept} loading={isPending}>
          {t.invite.acceptBtn}
        </Button>
      )}
    </div>
  );
}
