import React from "react";
import {
  BudgetsClient,
  type SerializedBudgetProgress,
} from "@/components/budgets/budgets-client";
import { ErrorBanner } from "@/components/ui/primitives";
import { calculateBudgetProgress } from "@/lib/domain/finance";
import { normalizeLocale } from "@/lib/i18n/config";
import { fetchWorkspaceLedger } from "@/services/ledger";
import { requireWorkspaceContext } from "@/services/workspace-context";

export default async function BudgetsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);
  const authRes = await requireWorkspaceContext(locale);
  if (authRes.envError !== null) return null;

  const { activeWorkspace, profile } = authRes.ctx;
  const ledgerRes = await fetchWorkspaceLedger(activeWorkspace.id);
  if (ledgerRes.error || !ledgerRes.data) {
    return <ErrorBanner message={ledgerRes.error ?? "Gagal memuat anggaran."} />;
  }

  const { budgets, transactions, categories } = ledgerRes.data;
  const expenseCategories = categories.filter(
    (c) => c.type === "expense" && !c.is_archived
  );

  const progress = calculateBudgetProgress(
    budgets,
    transactions,
    categories,
    activeWorkspace.id
  );

  const serialized: SerializedBudgetProgress[] = progress.map((p) => ({
    budgetId: p.budgetId,
    categoryId: p.categoryId,
    categoryName: p.categoryName,
    periodType: p.periodType,
    startDate: p.startDate,
    endDate: p.endDate,
    budgetAmountMinor: p.budgetAmount.toString(),
    spentAmountMinor: p.spentAmount.toString(),
    remainingAmountMinor: p.remainingAmount.toString(),
    percentUsed: p.percentUsed,
    status: p.status,
  }));

  return (
    <BudgetsClient
      locale={locale}
      workspaceId={activeWorkspace.id}
      currency={activeWorkspace.currency}
      dateFormat={profile?.date_format ?? "dd MMM yyyy"}
      expenseCategories={expenseCategories}
      items={serialized}
    />
  );
}
