import React from "react";
import { TransactionsClient } from "@/components/transactions/transactions-client";
import { ErrorBanner } from "@/components/ui/primitives";
import { normalizeLocale } from "@/lib/i18n/config";
import { fetchWorkspaceLedger } from "@/services/ledger";
import { requireWorkspaceContext } from "@/services/workspace-context";

export default async function TransactionsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const [{ locale: rawLocale }, sp] = await Promise.all([params, searchParams]);
  const locale = normalizeLocale(rawLocale);
  const authRes = await requireWorkspaceContext(locale);
  if (authRes.envError !== null) return null;

  const { activeWorkspace, profile } = authRes.ctx;
  const ledgerRes = await fetchWorkspaceLedger(activeWorkspace.id);
  if (ledgerRes.error || !ledgerRes.data) {
    return <ErrorBanner message={ledgerRes.error ?? "Gagal memuat transaksi."} />;
  }

  return (
    <TransactionsClient
      locale={locale}
      workspaceId={activeWorkspace.id}
      currency={activeWorkspace.currency}
      dateFormat={profile?.date_format ?? "dd MMM yyyy"}
      accounts={ledgerRes.data.accounts}
      categories={ledgerRes.data.categories}
      transactions={ledgerRes.data.transactions}
      openNewOnMount={sp.new === "1"}
    />
  );
}
