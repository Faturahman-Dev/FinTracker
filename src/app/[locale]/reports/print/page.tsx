import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PrintButton } from "@/components/reports/print-trigger";
import { ErrorBanner } from "@/components/ui/primitives";
import {
  calculateAccountBalances,
  calculateCategoryBreakdown,
  calculatePeriodComparison,
  resolveDateRange,
  type DateRangePreset,
} from "@/lib/domain/finance";
import { formatDisplayDate } from "@/lib/formatters/date";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatMoney, parseDecimalToMinor } from "@/lib/money";
import { fetchWorkspaceLedger } from "@/services/ledger";
import { requireWorkspaceContext } from "@/services/workspace-context";

const VALID_PRESETS = new Set<DateRangePreset>([
  "today",
  "last7days",
  "thisMonth",
  "lastMonth",
  "thisYear",
  "custom",
]);

export default async function PrintReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ period?: string; from?: string; to?: string }>;
}) {
  const [{ locale: rawLocale }, sp] = await Promise.all([params, searchParams]);
  const locale = normalizeLocale(rawLocale);
  const authRes = await requireWorkspaceContext(locale);
  if (authRes.envError !== null) return null;

  const { activeWorkspace, profile } = authRes.ctx;
  const t = getDictionary(locale);
  const currency = activeWorkspace.currency;
  const dateFormat = profile?.date_format ?? "dd MMM yyyy";

  const preset: DateRangePreset = VALID_PRESETS.has(sp.period as DateRangePreset)
    ? (sp.period as DateRangePreset)
    : "thisMonth";
  const range = resolveDateRange(preset, sp.from, sp.to);

  const ledgerRes = await fetchWorkspaceLedger(activeWorkspace.id);
  if (ledgerRes.error || !ledgerRes.data) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <ErrorBanner message={ledgerRes.error ?? "Gagal memuat laporan cetak."} />
      </div>
    );
  }

  const { accounts, categories, transactions } = ledgerRes.data;

  const comparison = calculatePeriodComparison(
    transactions,
    activeWorkspace.id,
    range.startDate,
    range.endDate,
    range.previousStartDate,
    range.previousEndDate
  );

  const expenseBreakdown = calculateCategoryBreakdown(
    transactions,
    categories,
    activeWorkspace.id,
    range.startDate,
    range.endDate,
    "expense"
  );

  const accountSnapshot = calculateAccountBalances(
    accounts,
    transactions,
    activeWorkspace.id,
    range.endDate
  );

  const periodTransactions = transactions.filter(
    (tx) =>
      tx.status === "posted" &&
      tx.transaction_date >= range.startDate &&
      tx.transaction_date <= range.endDate
  );

  const categoryMap = new Map(categories.map((c) => [c.id, c.name]));
  const accountMap = new Map(accounts.map((a) => [a.id, a.name]));
  const generatedDate = formatDisplayDate(
    new Date().toISOString().slice(0, 10),
    locale,
    dateFormat
  );

  return (
    <div className="min-h-dvh bg-white text-[#17191C]">
      {/* Non-printing action bar */}
      <div className="no-print border-b border-[#DFDDD4] bg-[#FAF9F5] px-4 py-3">
        <div className="max-w-4xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <Link
            href={`/${locale}/reports?period=${encodeURIComponent(range.preset)}&from=${encodeURIComponent(range.startDate)}&to=${encodeURIComponent(range.endDate)}`}
            className="inline-flex min-h-10 items-center gap-2 text-sm font-medium text-[#17191C] hover:text-[#115E3F]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>{t.reports.backToReports}</span>
          </Link>
          <PrintButton label={t.reports.printNow} />
        </div>
      </div>

      {/* Printable A4 Report Body */}
      <article className="max-w-4xl mx-auto px-6 py-8 space-y-8">
        <header className="border-b-2 border-[#17191C] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#4E535C]">
              {t.appName} · {t.workspace.types[activeWorkspace.type]}
            </p>
            <h1 className="mt-1 text-2xl font-bold text-[#17191C]">
              {t.reports.printViewTitle}
            </h1>
            <p className="mt-0.5 text-sm font-medium text-[#17191C]">
              {activeWorkspace.name} ({currency})
            </p>
          </div>
          <div className="text-sm text-[#4E535C] sm:text-right">
            <p className="font-semibold text-[#17191C]">
              {formatDisplayDate(range.startDate, locale, dateFormat)} -{" "}
              {formatDisplayDate(range.endDate, locale, dateFormat)}
            </p>
            <p className="text-xs">
              {t.reports.generatedAt}: {generatedDate}
            </p>
          </div>
        </header>

        {/* Key Summary Band */}
        <section className="grid grid-cols-3 gap-4 print-break-avoid">
          <div className="rounded-lg border border-[#D1D5DB] p-4">
            <p className="text-xs text-[#4E535C]">{t.dashboard.totalIncome}</p>
            <p className="mt-1 text-lg font-bold tabular-money text-[#115E3F]">
              {formatMoney(comparison.current.totalIncome, currency, locale)}
            </p>
          </div>
          <div className="rounded-lg border border-[#D1D5DB] p-4">
            <p className="text-xs text-[#4E535C]">{t.dashboard.totalExpense}</p>
            <p className="mt-1 text-lg font-bold tabular-money text-[#B42318]">
              {formatMoney(comparison.current.totalExpense, currency, locale)}
            </p>
          </div>
          <div className="rounded-lg border border-[#D1D5DB] p-4 bg-[#FAF9F5]">
            <p className="text-xs text-[#4E535C]">{t.dashboard.netCashflow}</p>
            <p className="mt-1 text-lg font-bold tabular-money text-[#17191C]">
              {formatMoney(comparison.current.netCashflow, currency, locale, {
                showSign: true,
              })}
            </p>
          </div>
        </section>

        <p className="text-xs text-[#4E535C]">{t.reports.cashflowDisclaimer}</p>

        {/* Expense Breakdown */}
        <section className="space-y-3 print-break-avoid">
          <h2 className="text-base font-bold border-b border-[#D1D5DB] pb-1.5">
            {t.reports.expenseByCategory}
          </h2>
          {expenseBreakdown.length === 0 ? (
            <p className="text-sm text-[#4E535C]">{t.dashboard.expenseByCategoryEmpty}</p>
          ) : (
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#D1D5DB] text-xs font-semibold text-[#4E535C]">
                  <th className="py-2">{t.common.category}</th>
                  <th className="py-2 text-right">{t.categories.transactionCount}</th>
                  <th className="py-2 text-right">%</th>
                  <th className="py-2 text-right">{t.common.amount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB] tabular-money">
                {expenseBreakdown.map((item) => (
                  <tr key={item.categoryId}>
                    <td className="py-2 font-medium">{item.categoryName}</td>
                    <td className="py-2 text-right text-[#4E535C]">{item.count}</td>
                    <td className="py-2 text-right text-[#4E535C]">
                      {item.percentage.toFixed(1)}%
                    </td>
                    <td className="py-2 text-right font-semibold">
                      {formatMoney(item.total, currency, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Account Balance Snapshot */}
        <section className="space-y-3 print-break-avoid">
          <h2 className="text-base font-bold border-b border-[#D1D5DB] pb-1.5">
            {t.reports.accountBalanceSummary}
          </h2>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D1D5DB] text-xs font-semibold text-[#4E535C]">
                <th className="py-2">{t.common.account}</th>
                <th className="py-2 text-right">{t.accounts.openingBalance}</th>
                <th className="py-2 text-right">{t.accounts.currentBalance}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB] tabular-money">
              {accountSnapshot.map((acc) => (
                <tr key={acc.accountId}>
                  <td className="py-2 font-medium">{acc.accountName}</td>
                  <td className="py-2 text-right text-[#4E535C]">
                    {formatMoney(acc.openingBalance, currency, locale)}
                  </td>
                  <td className="py-2 text-right font-semibold">
                    {formatMoney(acc.currentBalance, currency, locale)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Posted Transaction History */}
        <section className="space-y-3">
          <h2 className="text-base font-bold border-b border-[#D1D5DB] pb-1.5">
            {t.reports.periodHistory} ({periodTransactions.length})
          </h2>
          {periodTransactions.length === 0 ? (
            <p className="text-sm text-[#4E535C]">{t.dashboard.cashflowChartEmpty}</p>
          ) : (
            <table className="w-full text-left border-collapse text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-[#D1D5DB] text-xs font-semibold text-[#4E535C]">
                  <th className="py-2 pr-2">{t.common.date}</th>
                  <th className="py-2 px-2">{t.common.type}</th>
                  <th className="py-2 px-2">{t.common.category}</th>
                  <th className="py-2 px-2">{t.common.account}</th>
                  <th className="py-2 px-2">{t.common.description}</th>
                  <th className="py-2 pl-2 text-right">{t.common.amount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E7EB]">
                {periodTransactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2 pr-2 whitespace-nowrap tabular-money">
                      {formatDisplayDate(tx.transaction_date, locale, dateFormat)}
                    </td>
                    <td className="py-2 px-2">{t.transactions.types[tx.type]}</td>
                    <td className="py-2 px-2">
                      {tx.category_id ? (categoryMap.get(tx.category_id) ?? "-") : "-"}
                    </td>
                    <td className="py-2 px-2">
                      {tx.type === "transfer"
                        ? `${accountMap.get(tx.account_id) ?? "-"} -> ${
                            tx.destination_account_id
                              ? (accountMap.get(tx.destination_account_id) ?? "-")
                              : "-"
                          }`
                        : (accountMap.get(tx.account_id) ?? "-")}
                    </td>
                    <td className="py-2 px-2">{tx.description || "-"}</td>
                    <td className="py-2 pl-2 text-right font-semibold tabular-money whitespace-nowrap">
                      {formatMoney(parseDecimalToMinor(tx.amount), currency, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </article>
    </div>
  );
}
