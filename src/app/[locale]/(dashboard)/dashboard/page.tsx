import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  CheckCircle2,
  Plus,
  Wallet,
} from "lucide-react";
import {
  CashflowBarChart,
  CategoryExpenseChart,
} from "@/components/charts/finance-charts";
import { PeriodSelector } from "@/components/charts/period-selector";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Badge, Card, EmptyState, ErrorBanner } from "@/components/ui/primitives";
import {
  calculateAccountBalances,
  calculateBudgetProgress,
  calculateCashflowSeries,
  calculateCategoryBreakdown,
  calculatePeriodSummary,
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

export default async function DashboardPage({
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
    return <ErrorBanner message={ledgerRes.error ?? "Gagal memuat data dashboard."} />;
  }

  const { accounts, categories, transactions, budgets } = ledgerRes.data;

  const summary = calculatePeriodSummary(
    transactions,
    activeWorkspace.id,
    range.startDate,
    range.endDate
  );

  const accountBalances = calculateAccountBalances(
    accounts,
    transactions,
    activeWorkspace.id
  );
  const activeAccountBalances = accountBalances.filter((a) => a.isActive);
  const totalBalanceMinor = activeAccountBalances.reduce(
    (sum, a) => sum + a.currentBalance,
    BigInt(0)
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
  ).map((item) => ({
    name: item.categoryName,
    value: minorToNumber(item.total),
    percentage: item.percentage,
  }));

  const overlappingBudgets = budgets.filter(
    (b) => b.end_date >= range.startDate && b.start_date <= range.endDate
  );
  const budgetProgress = calculateBudgetProgress(
    overlappingBudgets,
    transactions,
    categories,
    activeWorkspace.id
  ).slice(0, 4);

  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const accountMap = new Map(accounts.map((a) => [a.id, a]));
  const recentTransactions = transactions
    .filter(
      (tx) =>
        tx.transaction_date >= range.startDate &&
        tx.transaction_date <= range.endDate
    )
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Header & Period Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">
            {t.dashboard.title}
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            {formatDisplayDate(range.startDate, locale, dateFormat)} -{" "}
            {formatDisplayDate(range.endDate, locale, dateFormat)} ·{" "}
            {activeWorkspace.name}
          </p>
        </div>
        <Link
          href={`/${locale}/transactions?new=1`}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover transition-colors shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.nav.quickRecord}</span>
        </Link>
      </div>

      <PeriodSelector
        locale={locale}
        activePreset={range.preset}
        startDate={range.startDate}
        endDate={range.endDate}
      />

      {/* Primary Focal Financial Band (Asymmetric Hierarchy) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Focal Card: Net Cashflow + Balance */}
        <Card className="lg:col-span-5 flex flex-col justify-between bg-surface-raised border-border-focal">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
              {t.dashboard.netCashflow}
            </p>
            <p
              className={`mt-2 text-3xl sm:text-4xl font-bold tabular-money tracking-tight ${
                summary.netCashflow < BigInt(0) ? "text-expense-text" : "text-income-text"
              }`}
            >
              {formatMoney(summary.netCashflow, currency, locale, { showSign: true })}
            </p>
            <p className="mt-1 text-xs text-ink-muted">{t.dashboard.subtitle}</p>
          </div>
          <div className="mt-5 pt-4 border-t border-border flex items-center justify-between gap-2">
            <div>
              <p className="text-xs text-ink-muted">{t.dashboard.totalBalance}</p>
              <p className="text-lg font-bold tabular-money text-ink">
                {formatMoney(totalBalanceMinor, currency, locale)}
              </p>
            </div>
            <Link
              href={`/${locale}/accounts`}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t.nav.accounts}
            </Link>
          </div>
        </Card>

        {/* Supporting Metrics */}
        <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-ink-muted">
                {t.dashboard.totalIncome}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-income-soft text-income-soft-ink">
                <ArrowDownLeft className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold tabular-money text-income-text">
                {formatMoney(summary.totalIncome, currency, locale)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {summary.incomeCount} {locale === "en" ? "posted entries" : "transaksi tercatat"} ·{" "}
                {t.dashboard.periodHint}
              </p>
            </div>
          </Card>

          <Card className="flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-medium text-ink-muted">
                {t.dashboard.totalExpense}
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-expense-soft text-expense-soft-ink">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <div className="mt-4">
              <p className="text-2xl font-bold tabular-money text-expense-text">
                {formatMoney(summary.totalExpense, currency, locale)}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                {summary.expenseCount} {locale === "en" ? "posted entries" : "transaksi tercatat"} ·{" "}
                {t.dashboard.periodHint}
              </p>
            </div>
          </Card>

          {/* Accounts strip */}
          <Card className="sm:col-span-2">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold text-ink flex items-center gap-2">
                <Wallet className="h-4 w-4 text-ink-muted" aria-hidden="true" />
                <span>{t.dashboard.accountsOverviewTitle}</span>
              </h2>
              <Link
                href={`/${locale}/accounts`}
                className="text-xs font-semibold text-accent-text hover:underline"
              >
                {t.common.edit}
              </Link>
            </div>
            {activeAccountBalances.length === 0 ? (
              <p className="text-sm text-ink-muted">{t.accounts.emptyDesc}</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {activeAccountBalances.slice(0, 6).map((acc) => (
                  <div
                    key={acc.accountId}
                    className="rounded-lg border border-border-subtle bg-surface-raised px-3 py-2"
                  >
                    <p className="text-xs text-ink-muted truncate">{acc.accountName}</p>
                    <p className="mt-0.5 text-sm font-bold tabular-money text-ink">
                      {formatMoney(acc.currentBalance, currency, locale)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 space-y-4">
          <h2 className="text-base font-semibold text-ink">
            {t.dashboard.cashflowChartTitle}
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
          <h2 className="text-base font-semibold text-ink">
            {t.dashboard.expenseByCategoryTitle}
          </h2>
          <CategoryExpenseChart
            data={expenseBreakdown}
            currency={currency}
            locale={locale}
            emptyLabel={t.dashboard.expenseByCategoryEmpty}
          />
        </Card>
      </div>

      {/* Bottom Row: Recent Transactions & Active Budgets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">
              {t.dashboard.recentTransactionsTitle}
            </h2>
            <Link
              href={`/${locale}/transactions`}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t.dashboard.viewAllTransactions}
            </Link>
          </div>

          {recentTransactions.length === 0 ? (
            <EmptyState
              title={t.dashboard.noTransactionsYet}
              description={t.transactions.emptyDesc}
              action={
                <Link
                  href={`/${locale}/transactions?new=1`}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-medium text-white hover:bg-accent-hover"
                >
                  {t.dashboard.recordFirstTransaction}
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-border-subtle">
              {recentTransactions.map((tx) => {
                const cat = tx.category_id ? categoryMap.get(tx.category_id) : null;
                const src = accountMap.get(tx.account_id);
                const dest = tx.destination_account_id
                  ? accountMap.get(tx.destination_account_id)
                  : null;
                const isVoided = tx.status === "voided";
                const amt = parseDecimalToMinor(tx.amount);
                return (
                  <li
                    key={tx.id}
                    className={`py-3 flex items-center justify-between gap-3 ${isVoided ? "opacity-60" : ""}`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                          tx.type === "income"
                            ? "bg-income-soft text-income-soft-ink"
                            : tx.type === "expense"
                              ? "bg-expense-soft text-expense-soft-ink"
                              : "bg-transfer-soft text-transfer-soft-ink"
                        }`}
                      >
                        {tx.type === "transfer" ? (
                          <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <CategoryIcon name={cat?.icon ?? "tag"} className="h-4 w-4" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className={`text-sm font-medium text-ink truncate ${isVoided ? "line-through" : ""}`}>
                          {tx.type === "transfer"
                            ? `${t.transactions.types.transfer}: ${src?.name ?? "-"} -> ${dest?.name ?? "-"}`
                            : (cat?.name ?? "-")}
                        </p>
                        <p className="text-xs text-ink-muted truncate">
                          {formatDisplayDate(tx.transaction_date, locale, dateFormat)}
                          {tx.description ? ` · ${tx.description}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`text-sm font-semibold tabular-money ${
                          isVoided
                            ? "text-ink-muted line-through"
                            : tx.type === "income"
                              ? "text-income-text"
                              : tx.type === "expense"
                                ? "text-expense-text"
                                : "text-transfer-text"
                        }`}
                      >
                        {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                        {formatMoney(amt, currency, locale)}
                      </p>
                      {isVoided && (
                        <Badge tone="neutral">{t.transactions.statuses.voided}</Badge>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-ink">
              {t.dashboard.budgetSummaryTitle}
            </h2>
            <Link
              href={`/${locale}/budgets`}
              className="text-xs font-semibold text-accent-text hover:underline"
            >
              {t.dashboard.viewAllBudgets}
            </Link>
          </div>

          {budgetProgress.length === 0 ? (
            <EmptyState
              title={t.budgets.emptyTitle}
              description={t.budgets.emptyDesc}
              action={
                <Link
                  href={`/${locale}/budgets`}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-border-strong bg-surface px-4 text-sm font-medium text-ink hover:bg-canvas"
                >
                  {t.budgets.addBudget}
                </Link>
              }
            />
          ) : (
            <div className="space-y-4">
              {budgetProgress.map((item) => {
                const barWidth = Math.min(100, Math.max(0, item.percentUsed));
                const tone =
                  item.status === "exceeded"
                    ? "expense"
                    : item.status === "warning"
                      ? "warning"
                      : "income";
                return (
                  <div key={item.budgetId} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-medium text-ink truncate">
                        {item.categoryName ?? t.budgets.allExpenses}
                      </span>
                      <Badge tone={tone}>
                        {item.status === "safe" ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>{item.percentUsed.toFixed(0)}%</span>
                      </Badge>
                    </div>
                    <div className="h-2 w-full rounded-full bg-border-subtle overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          item.status === "exceeded"
                            ? "bg-expense-bar"
                            : item.status === "warning"
                              ? "bg-warning-bar"
                              : "bg-income-bar"
                        }`}
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-xs text-ink-muted tabular-money">
                      <span>
                        {t.budgets.spent}: {formatMoney(item.spentAmount, currency, locale)}
                      </span>
                      <span>
                        {formatMoney(item.budgetAmount, currency, locale)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
