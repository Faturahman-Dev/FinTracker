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
  BudgetRadialRing,
  CashflowBarChart,
  CategoryExpenseChart,
} from "@/components/charts/finance-charts";
import { PeriodSelector } from "@/components/charts/period-selector";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Reveal } from "@/components/ui/motion-primitives";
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

  const totalFlow = summary.totalIncome + summary.totalExpense;
  const incomeRatio =
    totalFlow > BigInt(0)
      ? Math.max(8, Number((summary.totalIncome * BigInt(100)) / totalFlow))
      : 0;
  const expenseRatio =
    totalFlow > BigInt(0)
      ? Math.max(8, Number((summary.totalExpense * BigInt(100)) / totalFlow))
      : 0;

  return (
    <div className="space-y-6">
      <Reveal>
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[var(--ft-ink-muted)]">
              {t.dashboard.totalBalance} · {activeWorkspace.name}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-3">
              <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight tabular-money text-[var(--ft-ink)]">
                {formatMoney(totalBalanceMinor, currency, locale)}
              </h1>
              <Badge tone={summary.netCashflow < BigInt(0) ? "expense" : "income"}>
                {t.dashboard.netCashflow}:{" "}
                {formatMoney(summary.netCashflow, currency, locale, { showSign: true })}
              </Badge>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[var(--ft-ink-muted)]">
              {formatDisplayDate(range.startDate, locale, dateFormat)} -{" "}
              {formatDisplayDate(range.endDate, locale, dateFormat)}
            </p>
          </div>

          <Link
            href={`/${locale}/transactions?new=1`}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg ft-cta-mint px-4 text-sm font-semibold shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.quickRecord}</span>
          </Link>
        </div>
      </Reveal>

      <PeriodSelector
        locale={locale}
        activePreset={range.preset}
        startDate={range.startDate}
        endDate={range.endDate}
      />

      {/* Main Visual Row: Smooth Cashflow Curve + Income & Expenses Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Reveal delay={40} className="lg:col-span-8">
          <Card className="h-full space-y-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--ft-ink)]">
                {t.dashboard.cashflowChartTitle}
              </h2>
              <p className="text-xs text-[var(--ft-ink-muted)]">{t.dashboard.subtitle}</p>
            </div>
            <CashflowBarChart
              data={cashflowSeries}
              currency={currency}
              locale={locale}
              incomeLabel={t.transactions.types.income}
              expenseLabel={t.transactions.types.expense}
              emptyLabel={t.dashboard.cashflowChartEmpty}
            />
          </Card>
        </Reveal>

        <Reveal delay={110} className="lg:col-span-4">
          <Card className="h-full flex flex-col justify-between gap-5">
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-[var(--ft-ink)]">
                {t.reports.incomeVsExpense}
              </h2>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--ft-ink-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ft-ink-soft)]">
                    <ArrowDownLeft
                      className="h-3.5 w-3.5 text-[var(--ft-income)]"
                      aria-hidden="true"
                    />
                    {t.dashboard.totalIncome}
                  </span>
                  <span>
                    {summary.incomeCount} {locale === "en" ? "entries" : "entri"}
                  </span>
                </div>
                <p className="text-xl font-bold tabular-money text-[var(--ft-income)]">
                  {formatMoney(summary.totalIncome, currency, locale)}
                </p>
                <div className="h-2 w-full rounded-full bg-[var(--ft-surface-elevated)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${incomeRatio}%`,
                      background: "linear-gradient(90deg, #2EE5A8 0%, #38BDF8 100%)",
                    }}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--ft-ink-muted)]">
                  <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ft-ink-soft)]">
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-[var(--ft-expense)]"
                      aria-hidden="true"
                    />
                    {t.dashboard.totalExpense}
                  </span>
                  <span>
                    {summary.expenseCount} {locale === "en" ? "entries" : "entri"}
                  </span>
                </div>
                <p className="text-xl font-bold tabular-money text-[var(--ft-expense)]">
                  {formatMoney(summary.totalExpense, currency, locale)}
                </p>
                <div className="h-2 w-full rounded-full bg-[var(--ft-surface-elevated)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-out"
                    style={{
                      width: `${expenseRatio}%`,
                      background: "linear-gradient(90deg, #FF7B89 0%, #FBBF24 100%)",
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[var(--ft-border)] flex items-center justify-between text-sm">
              <span className="text-[var(--ft-ink-muted)]">{t.dashboard.netCashflow}</span>
              <span
                className={`font-bold tabular-money ${
                  summary.netCashflow < BigInt(0)
                    ? "text-[var(--ft-expense)]"
                    : "text-[var(--ft-income)]"
                }`}
              >
                {formatMoney(summary.netCashflow, currency, locale, { showSign: true })}
              </span>
            </div>
          </Card>
        </Reveal>
      </div>

      {/* Accounts Strip */}
      <Reveal delay={80}>
        <Card>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-sm font-semibold text-[var(--ft-ink)] flex items-center gap-2">
              <Wallet className="h-4 w-4 text-[var(--ft-transfer)]" aria-hidden="true" />
              <span>{t.dashboard.accountsOverviewTitle}</span>
            </h2>
            <Link
              href={`/${locale}/accounts`}
              className="text-xs font-semibold text-[var(--ft-transfer)] hover:underline"
            >
              {t.common.edit}
            </Link>
          </div>
          {activeAccountBalances.length === 0 ? (
            <p className="text-sm text-[var(--ft-ink-muted)]">{t.accounts.emptyDesc}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {activeAccountBalances.slice(0, 8).map((acc) => (
                <div
                  key={acc.accountId}
                  className="ft-card-interactive rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface-alt)] px-4 py-3"
                >
                  <p className="text-xs text-[var(--ft-ink-muted)] truncate">
                    {acc.accountName} · {t.accounts.types[acc.accountType]}
                  </p>
                  <p
                    className={`mt-1 text-base font-bold tabular-money ${
                      acc.currentBalance < BigInt(0)
                        ? "text-[var(--ft-expense)]"
                        : "text-[var(--ft-ink)]"
                    }`}
                  >
                    {formatMoney(acc.currentBalance, currency, locale)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Card>
      </Reveal>

      {/* Bottom Row: Recent Transactions + Radial Budget Goals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Reveal delay={60} className="lg:col-span-7">
          <Card className="h-full space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--ft-ink)]">
                {t.dashboard.recentTransactionsTitle}
              </h2>
              <Link
                href={`/${locale}/transactions`}
                className="text-xs font-semibold text-[var(--ft-transfer)] hover:underline"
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
                    className="inline-flex min-h-10 items-center justify-center rounded-lg ft-cta-mint px-4 text-sm font-semibold"
                  >
                    {t.dashboard.recordFirstTransaction}
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-[var(--ft-border-subtle)]">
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
                      className={`ft-row-interactive rounded-lg px-2 py-3 flex items-center justify-between gap-3 ${isVoided ? "opacity-55" : ""}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            tx.type === "income"
                              ? "bg-[var(--ft-income-bg)] text-[var(--ft-income)]"
                              : tx.type === "expense"
                                ? "bg-[var(--ft-expense-bg)] text-[var(--ft-expense)]"
                                : "bg-[var(--ft-transfer-bg)] text-[var(--ft-transfer)]"
                          }`}
                        >
                          {tx.type === "transfer" ? (
                            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <CategoryIcon name={cat?.icon ?? "tag"} className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p
                            className={`text-sm font-medium text-[var(--ft-ink)] truncate ${
                              isVoided ? "line-through" : ""
                            }`}
                          >
                            {tx.type === "transfer"
                              ? `${t.transactions.types.transfer}: ${src?.name ?? "-"} -> ${dest?.name ?? "-"}`
                              : (cat?.name ?? "-")}
                          </p>
                          <p className="text-xs text-[var(--ft-ink-muted)] truncate">
                            {formatDisplayDate(tx.transaction_date, locale, dateFormat)}
                            {tx.description ? ` · ${tx.description}` : ""}
                          </p>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <p
                          className={`text-sm font-semibold tabular-money ${
                            isVoided
                              ? "text-[var(--ft-ink-muted)] line-through"
                              : tx.type === "income"
                                ? "text-[var(--ft-income)]"
                                : tx.type === "expense"
                                  ? "text-[var(--ft-expense)]"
                                  : "text-[var(--ft-transfer)]"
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
        </Reveal>

        <Reveal delay={120} className="lg:col-span-5">
          <Card className="h-full space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-[var(--ft-ink)]">
                {t.dashboard.budgetSummaryTitle}
              </h2>
              <Link
                href={`/${locale}/budgets`}
                className="text-xs font-semibold text-[var(--ft-transfer)] hover:underline"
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
                    className="ft-btn inline-flex min-h-10 items-center justify-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-4 text-sm font-medium text-[var(--ft-ink)] hover:bg-[var(--ft-surface-elevated)]"
                  >
                    {t.budgets.addBudget}
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {budgetProgress.map((item) => {
                  const tone =
                    item.status === "exceeded"
                      ? "expense"
                      : item.status === "warning"
                        ? "warning"
                        : "income";
                  return (
                    <div
                      key={item.budgetId}
                      className="ft-card-interactive rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface-alt)] p-3.5 flex flex-col items-center text-center gap-2.5"
                    >
                      <BudgetRadialRing
                        percent={item.percentUsed}
                        status={item.status}
                        size={74}
                      />
                      <div className="min-w-0 w-full">
                        <p className="text-sm font-semibold text-[var(--ft-ink)] truncate">
                          {item.categoryName ?? t.budgets.allExpenses}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--ft-ink-muted)] tabular-money">
                          {formatMoney(item.spentAmount, currency, locale)} /{" "}
                          {formatMoney(item.budgetAmount, currency, locale)}
                        </p>
                      </div>
                      <Badge tone={tone}>
                        {item.status === "safe" ? (
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        ) : (
                          <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                        )}
                        <span>
                          {item.status === "exceeded"
                            ? t.budgets.statusExceeded
                            : item.status === "warning"
                              ? t.budgets.statusWarning
                              : t.budgets.statusSafe}
                        </span>
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </Reveal>
      </div>

      {/* Category Breakdown */}
      <Reveal delay={90}>
        <Card className="space-y-4">
          <h2 className="text-base font-semibold text-[var(--ft-ink)]">
            {t.dashboard.expenseByCategoryTitle}
          </h2>
          <CategoryExpenseChart
            data={expenseBreakdown}
            currency={currency}
            locale={locale}
            emptyLabel={t.dashboard.expenseByCategoryEmpty}
          />
        </Card>
      </Reveal>
    </div>
  );
}
