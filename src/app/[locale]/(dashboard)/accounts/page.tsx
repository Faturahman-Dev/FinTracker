import React from "react";
import { AccountsClient, type AccountSummaryRow } from "@/components/accounts/accounts-client";
import { ErrorBanner } from "@/components/ui/primitives";
import { calculateAccountBalances } from "@/lib/domain/finance";
import { normalizeLocale } from "@/lib/i18n/config";
import { fetchWorkspaceLedger } from "@/services/ledger";
import { requireWorkspaceContext } from "@/services/workspace-context";

export default async function AccountsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const authRes = await requireWorkspaceContext(locale);
  if (authRes.envError !== null) return null;

  const { activeWorkspace } = authRes.ctx;
  const ledgerRes = await fetchWorkspaceLedger(activeWorkspace.id);
  if (ledgerRes.error || !ledgerRes.data) {
    return <ErrorBanner message={ledgerRes.error ?? "Gagal memuat data akun."} />;
  }

  const { accounts, transactions } = ledgerRes.data;
  const balances = calculateAccountBalances(accounts, transactions, activeWorkspace.id);
  const balanceById = new Map(balances.map((b) => [b.accountId, b]));

  const txCountByAccount = new Map<string, number>();
  for (const tx of transactions) {
    txCountByAccount.set(tx.account_id, (txCountByAccount.get(tx.account_id) ?? 0) + 1);
    if (tx.destination_account_id) {
      txCountByAccount.set(
        tx.destination_account_id,
        (txCountByAccount.get(tx.destination_account_id) ?? 0) + 1
      );
    }
  }

  const rows: AccountSummaryRow[] = accounts.map((acc) => {
    const b = balanceById.get(acc.id);
    return {
      account: acc,
      openingBalanceMinor: (b?.openingBalance ?? BigInt(0)).toString(),
      currentBalanceMinor: (b?.currentBalance ?? BigInt(0)).toString(),
      totalIncomeMinor: (b?.totalIncome ?? BigInt(0)).toString(),
      totalExpenseMinor: (b?.totalExpense ?? BigInt(0)).toString(),
      transactionCount: txCountByAccount.get(acc.id) ?? 0,
    };
  });

  return (
    <AccountsClient
      locale={locale}
      workspaceId={activeWorkspace.id}
      currency={activeWorkspace.currency}
      rows={rows}
    />
  );
}
