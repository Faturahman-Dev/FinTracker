import React from "react";
import {
  CategoriesClient,
  type CategoryStatsRow,
} from "@/components/categories/categories-client";
import { ErrorBanner } from "@/components/ui/primitives";
import { normalizeLocale } from "@/lib/i18n/config";
import { parseDecimalToMinor } from "@/lib/money";
import { fetchWorkspaceLedger } from "@/services/ledger";
import { requireWorkspaceContext } from "@/services/workspace-context";

export default async function CategoriesPage({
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
    return <ErrorBanner message={ledgerRes.error ?? "Gagal memuat kategori."} />;
  }

  const { categories, transactions } = ledgerRes.data;

  const statsMap = new Map<string, { count: number; postedTotal: bigint }>();
  for (const tx of transactions) {
    if (!tx.category_id) continue;
    const entry = statsMap.get(tx.category_id) ?? { count: 0, postedTotal: BigInt(0) };
    entry.count += 1;
    if (tx.status === "posted") {
      entry.postedTotal += parseDecimalToMinor(tx.amount);
    }
    statsMap.set(tx.category_id, entry);
  }

  const rows: CategoryStatsRow[] = categories.map((cat) => {
    const st = statsMap.get(cat.id) ?? { count: 0, postedTotal: BigInt(0) };
    return {
      category: cat,
      transactionCount: st.count,
      postedTotalMinor: st.postedTotal.toString(),
    };
  });

  return (
    <CategoriesClient
      locale={locale}
      workspaceId={activeWorkspace.id}
      currency={activeWorkspace.currency}
      rows={rows}
    />
  );
}
