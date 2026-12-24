"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { acceptInvitationAction, createWorkspaceAction } from "@/actions/workspace";
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  FieldLabel,
  Input,
  Select,
} from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatInputAmount } from "@/lib/money";
import type {
  AccountType,
  CurrencyCode,
  Locale,
  PendingInvitationSummary,
  WorkspaceType,
} from "@/types/database";

export function OnboardingClient({
  locale,
  pendingInvites,
}: {
  locale: Locale;
  pendingInvites: PendingInvitationSummary[];
}) {
  const t = getDictionary(locale);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<WorkspaceType>("personal");
  const [currency, setCurrency] = useState<CurrencyCode>("IDR");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [initialAccountName, setInitialAccountName] = useState(
    locale === "en" ? "Cash" : "Kas Tunai"
  );
  const [initialAccountType, setInitialAccountType] = useState<AccountType>("cash");
  const [initialBalanceInput, setInitialBalanceInput] = useState("0");

  function handleAcceptInvite(token: string) {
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

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createWorkspaceAction(locale, {
        name,
        type,
        currency,
        timezone,
        initialAccountName,
        initialAccountType,
        initialBalanceInput,
      });
      if (!res.ok) {
        setError(res.error ?? "Gagal membuat workspace.");
        return;
      }
      router.push(`/${locale}/dashboard`);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {pendingInvites.length > 0 && (
        <Card className="space-y-3 border-[var(--ft-income-border)] bg-[var(--ft-income-bg)]">
          <h2 className="text-base font-semibold text-[var(--ft-income)]">
            {t.onboarding.pendingInvitesTitle}
          </h2>
          <div className="space-y-2.5">
            {pendingInvites.map((inv) => (
              <div
                key={inv.invitation_id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-lg border border-[var(--ft-border)] bg-[var(--ft-surface)] p-3.5"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ft-ink)]">
                    {inv.workspace_name}
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge tone="neutral">{t.workspace.types[inv.workspace_type]}</Badge>
                    <Badge tone="income">{t.workspace.roles[inv.role]}</Badge>
                  </div>
                </div>
                <Button
                  size="sm"
                  onClick={() => handleAcceptInvite(inv.token)}
                  loading={isPending}
                >
                  {t.onboarding.acceptInvite}
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && <ErrorBanner message={error} />}

          <div>
            <FieldLabel htmlFor="ob-name" required>
              {t.onboarding.workspaceName}
            </FieldLabel>
            <Input
              id="ob-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                locale === "en"
                  ? "e.g. Personal Finance or My Shop"
                  : "Contoh: Keuangan Pribadi atau Toko Saya"
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <FieldLabel htmlFor="ob-type">{t.onboarding.workspaceType}</FieldLabel>
              <Select
                id="ob-type"
                value={type}
                onChange={(e) => setType(e.target.value as WorkspaceType)}
              >
                <option value="personal">{t.workspace.types.personal}</option>
                <option value="business">{t.workspace.types.business}</option>
                <option value="project">{t.workspace.types.project}</option>
                <option value="other">{t.workspace.types.other}</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="ob-currency">{t.onboarding.currency}</FieldLabel>
              <Select
                id="ob-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              >
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD ($)</option>
                <option value="SGD">SGD (S$)</option>
                <option value="EUR">EUR (€)</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="ob-tz">{t.onboarding.timezone}</FieldLabel>
              <Select
                id="ob-tz"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
              >
                <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                <option value="Asia/Singapore">Asia/Singapore</option>
                <option value="UTC">UTC</option>
              </Select>
            </div>
          </div>

          <div className="pt-4 border-t border-[var(--ft-border)] space-y-4">
            <h2 className="text-sm font-semibold text-[var(--ft-ink)]">
              {t.onboarding.initialAccountSection}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <FieldLabel htmlFor="ob-acc-name">
                  {t.onboarding.initialAccountName}
                </FieldLabel>
                <Input
                  id="ob-acc-name"
                  value={initialAccountName}
                  onChange={(e) => setInitialAccountName(e.target.value)}
                  placeholder={locale === "en" ? "Cash / Bank" : "Kas Tunai / Bank"}
                />
              </div>
              <div>
                <FieldLabel htmlFor="ob-acc-type">
                  {t.onboarding.initialAccountType}
                </FieldLabel>
                <Select
                  id="ob-acc-type"
                  value={initialAccountType}
                  onChange={(e) => setInitialAccountType(e.target.value as AccountType)}
                >
                  <option value="cash">{t.accounts.types.cash}</option>
                  <option value="bank">{t.accounts.types.bank}</option>
                  <option value="ewallet">{t.accounts.types.ewallet}</option>
                  <option value="business_account">{t.accounts.types.business_account}</option>
                  <option value="other">{t.accounts.types.other}</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="ob-acc-bal">
                  {t.onboarding.initialBalance} ({currency})
                </FieldLabel>
                <Input
                  id="ob-acc-bal"
                  inputMode="decimal"
                  className="tabular-money"
                  value={initialBalanceInput}
                  onChange={(e) =>
                    setInitialBalanceInput(formatInputAmount(e.target.value, locale))
                  }
                />
              </div>
            </div>
          </div>

          <Button type="submit" className="w-full" loading={isPending}>
            {t.onboarding.createWorkspaceBtn}
          </Button>
        </form>
      </Card>
    </div>
  );
}
