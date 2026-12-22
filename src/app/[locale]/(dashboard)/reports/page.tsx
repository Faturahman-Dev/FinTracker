import React from "react";
import Link from "next/link";
import { Download, Printer } from "lucide-react";
import {
  CashflowBarChart,
  CategoryExpenseChart,
} from "@/components/charts/finance-charts";
import { PeriodSelector } from "@/components/charts/period-selector";
import { Badge, Card, EmptyState, ErrorBanner } from "@/components/ui/primitives";
import {
  calculateAccountBalances,
  calculateCashflowSeries,
  calculateCategoryBreakdown,
  calculatePeriodComparison,
  resolveDateRange,
  type DateRangePreset,
} from "@/lib/domain/finance";
import { formatDisplayDate, formatShortBucket } from "@/lib/formatters/date";
import { normalizeLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatMoney, minorToNumber, parseDecimalToMinor } from "@/lib/money";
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

export default async function ReportsPage({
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
    return <ErrorBanner message={ledgerRes.error ?? "Gagal memuat laporan."} />;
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

  const granularity = range.preset === "thisYear" ? "month" : "day";
  const cashflowSeries = calculateCashflowSeries(
    transactions,
    activeWorkspace.id,
    range.startDate,
    range.endDate,
    granularity
  ).map((pt) => ({
    label: formatShortBucket(pt.bucket, locale),
    income: minorToNumber(pt.income),
    expense: minorToNumber(pt.expense),
  }));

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

  const csvHref = `/api/export/csv?workspaceId=${encodeURIComponent(
    activeWorkspace.id
  )}&from=${encodeURIComponent(range.startDate)}&to=${encodeURIComponent(range.endDate)}`;
  const printHref = `/${locale}/reports/print?period=${encodeURIComponent(
    range.preset
  )}&from=${encodeURIComponent(range.startDate)}&to=${encodeURIComponent(range.endDate)}`;

  return (
    <div className="space-y-6">
      {/* Header + Export Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#17191C]">
            {t.reports.title}
          </h1>
          <p className="mt-1 text-sm text-[#4E535C]">
            {formatDisplayDate(range.startDate, locale, dateFormat)} -{" "}
            {formatDisplayDate(range.endDate, locale, dateFormat)} ·{" "}
            {activeWorkspace.name}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <a
            href={csvHref}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#9E9B90] bg-white px-4 text-sm font-medium text-[#17191C] hover:bg-[#F6F5F0]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t.reports.exportCsv}</span>
          </a>
          <Link
            href={printHref}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#115E3F] px-4 text-sm font-medium text-white hover:bg-[#0C4930]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>{t.reports.printPdf}</span>
          </Link>
        </div>
      </div>

      <PeriodSelector
        locale={locale}
        activePreset={range.preset}
        startDate={range.startDate}
        endDate={range.endDate}
      />

      {/* Income vs Expense Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <p className="text-xs font-medium text-[#4E535C]">{t.dashboard.totalIncome}</p>
          <p className="mt-1.5 text-2xl font-bold tabular-money text-[#115E3F]">
            {formatMoney(comparison.current.totalIncome, currency, locale)}
          </p>
        </Card>
        <Card>
          <p className="text-xs font-medium text-[#4E535C]">{t.dashboard.totalExpense}</p>
          <p className="mt-1.5 text-2xl font-bold tabular-money text-[#B42318]">
            {formatMoney(comparison.current.totalExpense, currency, locale)}
          </p>
        </Card>
        <Card className="bg-[#FAF9F5]">
          <p className="text-xs font-medium text-[#4E535C]">{t.dashboard.netCashflow}</p>
          <p
            className={`mt-1.5 text-2xl font-bold tabular-money ${
              comparison.current.netCashflow < BigInt(0)
                ? "text-[#B42318]"
                : "text-[#115E3F]"
            }`}
          >
            {formatMoney(comparison.current.netCashflow, currency, locale, {
              showSign: true,
            })}
          </p>
        </Card>
      </div>

      <p className="rounded-lg border border-[#DFDDD4] bg-[#FAF9F5] px-4 py-2.5 text-xs text-[#4E535C]">
        {t.reports.cashflowDisclaimer}
      </p>

      {/* Period Comparison Table */}
      <Card className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#17191C]">
            {t.reports.periodComparison}
          </h2>
          <p className="text-xs text-[#4E535C]">
            {t.reports.previousPeriod}:{" "}
            {formatDisplayDate(range.previousStartDate, locale, dateFormat)} -{" "}
            {formatDisplayDate(range.previousEndDate, locale, dateFormat)}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DFDDD4] text-xs font-semibold text-[#4E535C]">
                <th className="py-2.5 pr-4">{t.common.type}</th>
                <th className="py-2.5 px-4 text-right">{t.reports.currentPeriod}</th>
                <th className="py-2.5 px-4 text-right">{t.reports.previousPeriod}</th>
                <th className="py-2.5 pl-4 text-right">{t.reports.change}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEAE2] tabular-money">
              <tr>
                <td className="py-3 pr-4 font-medium text-[#17191C]">
                  {t.dashboard.totalIncome}
                </td>
                <td className="py-3 px-4 text-right font-semibold text-[#115E3F]">
                  {formatMoney(comparison.current.totalIncome, currency, locale)}
                </td>
                <td className="py-3 px-4 text-right text-[#4E535C]">
                  {formatMoney(comparison.previous.totalIncome, currency, locale)}
                </td>
                <td className="py-3 pl-4 text-right font-medium">
                  {formatMoney(comparison.incomeDelta, currency, locale, { showSign: true })}
                  {comparison.incomeChangePercent !== null && (
                    <span className="ml-1.5 text-xs text-[#4E535C]">
                      ({comparison.incomeChangePercent > 0 ? "+" : ""}
                      {comparison.incomeChangePercent.toFixed(1)}%)
                    </span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-medium text-[#17191C]">
                  {t.dashboard.totalExpense}
                </td>
                <td className="py-3 px-4 text-right font-semibold text-[#B42318]">
                  {formatMoney(comparison.current.totalExpense, currency, locale)}
                </td>
                <td className="py-3 px-4 text-right text-[#4E535C]">
                  {formatMoney(comparison.previous.totalExpense, currency, locale)}
                </td>
                <td className="py-3 pl-4 text-right font-medium">
                  {formatMoney(comparison.expenseDelta, currency, locale, { showSign: true })}
                  {comparison.expenseChangePercent !== null && (
                    <span className="ml-1.5 text-xs text-[#4E535C]">
                      ({comparison.expenseChangePercent > 0 ? "+" : ""}
                      {comparison.expenseChangePercent.toFixed(1)}%)
                    </span>
                  )}
                </td>
              </tr>
              <tr>
                <td className="py-3 pr-4 font-semibold text-[#17191C]">
                  {t.dashboard.netCashflow}
                </td>
                <td className="py-3 px-4 text-right font-bold text-[#17191C]">
                  {formatMoney(comparison.current.netCashflow, currency, locale, {
                    showSign: true,
                  })}
                </td>
                <td className="py-3 px-4 text-right text-[#4E535C]">
                  {formatMoney(comparison.previous.netCashflow, currency, locale, {
                    showSign: true,
                  })}
                </td>
                <td className="py-3 pl-4 text-right font-semibold">
                  {formatMoney(comparison.netDelta, currency, locale, { showSign: true })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-semibold text-[#17191C]">
            {t.reports.cashflowTrend}
          </h2>
          <CashflowBarChart
            data={cashflowSeries}
            currency={currency}
            locale={locale}
            incomeLabel={t.transactions.types.income}
            expenseLabel={t.transactions.types.expense}
            emptyLabel={t.dashboard.cashflowChartEmpty}
          />
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <h2 className="text-base font-semibold text-[#17191C]">
            {t.reports.expenseByCategory}
          </h2>
          <CategoryExpenseChart
            data={expenseBreakdown.map((e) => ({
              name: e.categoryName,
              value: minorToNumber(e.total),
              percentage: e.percentage,
            }))}
            currency={currency}
            locale={locale}
            emptyLabel={t.dashboard.expenseByCategoryEmpty}
          />
        </Card>
      </div>

      {/* Account Balances Snapshot */}
      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-[#17191C]">
          {t.reports.accountBalanceSummary}
        </h2>
        {accountSnapshot.length === 0 ? (
          <p className="text-sm text-[#4E535C]">{t.accounts.emptyTitle}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DFDDD4] text-xs font-semibold text-[#4E535C]">
                  <th className="py-2.5 pr-4">{t.common.account}</th>
                  <th className="py-2.5 px-4 text-right">{t.accounts.openingBalance}</th>
                  <th className="py-2.5 px-4 text-right">{t.transactions.types.income}</th>
                  <th className="py-2.5 px-4 text-right">{t.transactions.types.expense}</th>
                  <th className="py-2.5 pl-4 text-right">{t.accounts.currentBalance}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE2] tabular-money">
                {accountSnapshot.map((acc) => (
                  <tr key={acc.accountId}>
                    <td className="py-3 pr-4 font-medium text-[#17191C]">
                      {acc.accountName}
                    </td>
                    <td className="py-3 px-4 text-right text-[#4E535C]">
                      {formatMoney(acc.openingBalance, currency, locale)}
                    </td>
                    <td className="py-3 px-4 text-right text-[#115E3F]">
                      +{formatMoney(acc.totalIncome, currency, locale)}
                    </td>
                    <td className="py-3 px-4 text-right text-[#B42318]">
                      -{formatMoney(acc.totalExpense, currency, locale)}
                    </td>
                    <td className="py-3 pl-4 text-right font-bold text-[#17191C]">
                      {formatMoney(acc.currentBalance, currency, locale)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Period Transaction History */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-[#17191C]">
            {t.reports.periodHistory} ({periodTransactions.length})
          </h2>
        </div>

        {periodTransactions.length === 0 ? (
          <EmptyState
            title={t.transactions.emptyTitle}
            description={t.dashboard.cashflowChartEmpty}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DFDDD4] text-xs font-semibold text-[#4E535C]">
                  <th className="py-2.5 pr-4">{t.common.date}</th>
                  <th className="py-2.5 px-4">{t.common.type}</th>
                  <th className="py-2.5 px-4">{t.common.category}</th>
                  <th className="py-2.5 px-4">{t.common.account}</th>
                  <th className="py-2.5 px-4">{t.common.description}</th>
                  <th className="py-2.5 pl-4 text-right">{t.common.amount}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEAE2]">
                {periodTransactions.map((tx) => {
                  const amt = parseDecimalToMinor(tx.amount);
                  return (
                    <tr key={tx.id}>
                      <td className="py-2.5 pr-4 whitespace-nowrap text-[#4E535C] tabular-money">
                        {formatDisplayDate(tx.transaction_date, locale, dateFormat)}
                      </td>
                      <td className="py-2.5 px-4">
                        <Badge tone={tx.type}>{t.transactions.types[tx.type]}</Badge>
                      </td>
                      <td className="py-2.5 px-4 text-[#17191C]">
                        {tx.category_id ? (categoryMap.get(tx.category_id) ?? "-") : "-"}
                      </td>
                      <td className="py-2.5 px-4 text-[#4E535C]">
                        {tx.type === "transfer"
                          ? `${accountMap.get(tx.account_id) ?? "-"} -> ${
                              tx.destination_account_id
                                ? (accountMap.get(tx.destination_account_id) ?? "-")
                                : "-"
                            }`
                          : (accountMap.get(tx.account_id) ?? "-")}
                      </td>
                      <td className="py-2.5 px-4 text-[#4E535C] max-w-xs truncate">
                        {tx.description || "-"}
                      </td>
                      <td className="py-2.5 pl-4 text-right font-semibold tabular-money whitespace-nowrap">
                        {formatMoney(amt, currency, locale)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
