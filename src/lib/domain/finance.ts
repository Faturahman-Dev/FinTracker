import {
  endOfMonth,
  endOfYear,
  format,
  startOfMonth,
  startOfYear,
  subDays,
  subMonths,
  differenceInCalendarDays,
  parseISO,
} from "date-fns";
import type { Account, Budget, Category, Transaction } from "@/types/database";
import { calculatePercent, parseDecimalToMinor } from "@/lib/money";

export type DateRangePreset =
  | "today"
  | "last7days"
  | "thisMonth"
  | "lastMonth"
  | "thisYear"
  | "custom";

export interface ResolvedDateRange {
  preset: DateRangePreset;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  previousStartDate: string;
  previousEndDate: string;
}

export interface AccountBalanceResult {
  accountId: string;
  accountName: string;
  accountType: Account["type"];
  isActive: boolean;
  openingBalance: bigint;
  totalIncome: bigint;
  totalExpense: bigint;
  totalTransferIn: bigint;
  totalTransferOut: bigint;
  currentBalance: bigint;
}

export interface PeriodSummary {
  totalIncome: bigint;
  totalExpense: bigint;
  netCashflow: bigint;
  incomeCount: number;
  expenseCount: number;
  transferCount: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  categoryName: string;
  icon: string;
  total: bigint;
  count: number;
  percentage: number;
}

export interface CashflowPoint {
  bucket: string; // YYYY-MM-DD or YYYY-MM
  income: bigint;
  expense: bigint;
  net: bigint;
}

export interface BudgetProgressItem {
  budgetId: string;
  categoryId: string | null;
  categoryName: string | null;
  periodType: Budget["period_type"];
  startDate: string;
  endDate: string;
  budgetAmount: bigint;
  spentAmount: bigint;
  remainingAmount: bigint;
  percentUsed: number;
  status: "safe" | "warning" | "exceeded";
}

export interface PeriodComparison {
  current: PeriodSummary;
  previous: PeriodSummary;
  incomeDelta: bigint;
  incomeChangePercent: number | null;
  expenseDelta: bigint;
  expenseChangePercent: number | null;
  netDelta: bigint;
}

function isWithinRange(dateStr: string, startDate: string, endDate: string): boolean {
  return dateStr >= startDate && dateStr <= endDate;
}

function isValidPostedTransaction(tx: Transaction, workspaceId: string): boolean {
  return tx.workspace_id === workspaceId && tx.status === "posted";
}

/**
 * Resolves a date preset (or custom range) into deterministic YYYY-MM-DD boundaries
 * along with the immediately preceding comparison period of equal structure.
 */
export function resolveDateRange(
  preset: DateRangePreset,
  customStart?: string,
  customEnd?: string,
  referenceDate: Date = new Date()
): ResolvedDateRange {
  const fmt = (d: Date) => format(d, "yyyy-MM-dd");

  if (preset === "today") {
    const today = fmt(referenceDate);
    const yesterday = fmt(subDays(referenceDate, 1));
    return {
      preset,
      startDate: today,
      endDate: today,
      previousStartDate: yesterday,
      previousEndDate: yesterday,
    };
  }

  if (preset === "last7days") {
    const end = referenceDate;
    const start = subDays(referenceDate, 6);
    const prevEnd = subDays(start, 1);
    const prevStart = subDays(prevEnd, 6);
    return {
      preset,
      startDate: fmt(start),
      endDate: fmt(end),
      previousStartDate: fmt(prevStart),
      previousEndDate: fmt(prevEnd),
    };
  }

  if (preset === "lastMonth") {
    const prevMonthRef = subMonths(referenceDate, 1);
    const start = startOfMonth(prevMonthRef);
    const end = endOfMonth(prevMonthRef);
    const twoMonthsAgo = subMonths(referenceDate, 2);
    return {
      preset,
      startDate: fmt(start),
      endDate: fmt(end),
      previousStartDate: fmt(startOfMonth(twoMonthsAgo)),
      previousEndDate: fmt(endOfMonth(twoMonthsAgo)),
    };
  }

  if (preset === "thisYear") {
    const start = startOfYear(referenceDate);
    const end = endOfYear(referenceDate);
    const prevYearStart = startOfYear(new Date(referenceDate.getFullYear() - 1, 0, 1));
    const prevYearEnd = endOfYear(prevYearStart);
    return {
      preset,
      startDate: fmt(start),
      endDate: fmt(end),
      previousStartDate: fmt(prevYearStart),
      previousEndDate: fmt(prevYearEnd),
    };
  }

  if (preset === "custom" && customStart && customEnd) {
    const safeStart = customStart <= customEnd ? customStart : customEnd;
    const safeEnd = customStart <= customEnd ? customEnd : customStart;
    const startObj = parseISO(safeStart);
    const endObj = parseISO(safeEnd);
    const spanDays = Math.max(0, differenceInCalendarDays(endObj, startObj));
    const prevEnd = subDays(startObj, 1);
    const prevStart = subDays(prevEnd, spanDays);
    return {
      preset: "custom",
      startDate: safeStart,
      endDate: safeEnd,
      previousStartDate: fmt(prevStart),
      previousEndDate: fmt(prevEnd),
    };
  }

  // Default: thisMonth
  const start = startOfMonth(referenceDate);
  const end = endOfMonth(referenceDate);
  const prevMonthRef = subMonths(referenceDate, 1);
  return {
    preset: "thisMonth",
    startDate: fmt(start),
    endDate: fmt(end),
    previousStartDate: fmt(startOfMonth(prevMonthRef)),
    previousEndDate: fmt(endOfMonth(prevMonthRef)),
  };
}

/**
 * Single source of truth for account balances:
 * currentBalance = opening_balance + posted_income - posted_expense + posted_transfer_in - posted_transfer_out
 */
export function calculateAccountBalances(
  accounts: readonly Account[],
  transactions: readonly Transaction[],
  workspaceId: string,
  asOfDate?: string
): AccountBalanceResult[] {
  const map = new Map<string, AccountBalanceResult>();

  for (const acc of accounts) {
    if (acc.workspace_id !== workspaceId) continue;
    const opening = parseDecimalToMinor(acc.opening_balance);
    map.set(acc.id, {
      accountId: acc.id,
      accountName: acc.name,
      accountType: acc.type,
      isActive: acc.is_active,
      openingBalance: opening,
      totalIncome: BigInt(0),
      totalExpense: BigInt(0),
      totalTransferIn: BigInt(0),
      totalTransferOut: BigInt(0),
      currentBalance: opening,
    });
  }

  for (const tx of transactions) {
    if (!isValidPostedTransaction(tx, workspaceId)) continue;
    if (asOfDate && tx.transaction_date > asOfDate) continue;

    const amt = parseDecimalToMinor(tx.amount);
    if (amt <= BigInt(0)) continue;

    const src = map.get(tx.account_id);

    if (tx.type === "income" && src) {
      src.totalIncome += amt;
      src.currentBalance += amt;
    } else if (tx.type === "expense" && src) {
      src.totalExpense += amt;
      src.currentBalance -= amt;
    } else if (tx.type === "transfer") {
      if (src) {
        src.totalTransferOut += amt;
        src.currentBalance -= amt;
      }
      if (tx.destination_account_id) {
        const dest = map.get(tx.destination_account_id);
        if (dest) {
          dest.totalTransferIn += amt;
          dest.currentBalance += amt;
        }
      }
    }
  }

  return Array.from(map.values());
}

/**
 * Calculates total income, expense, and net cashflow for an active workspace and period.
 * Transfers and voided transactions are strictly excluded from income/expense totals.
 */
export function calculatePeriodSummary(
  transactions: readonly Transaction[],
  workspaceId: string,
  startDate: string,
  endDate: string
): PeriodSummary {
  let totalIncome = BigInt(0);
  let totalExpense = BigInt(0);
  let incomeCount = 0;
  let expenseCount = 0;
  let transferCount = 0;

  for (const tx of transactions) {
    if (!isValidPostedTransaction(tx, workspaceId)) continue;
    if (!isWithinRange(tx.transaction_date, startDate, endDate)) continue;

    const amt = parseDecimalToMinor(tx.amount);
    if (amt <= BigInt(0)) continue;

    if (tx.type === "income") {
      totalIncome += amt;
      incomeCount += 1;
    } else if (tx.type === "expense") {
      totalExpense += amt;
      expenseCount += 1;
    } else if (tx.type === "transfer") {
      transferCount += 1;
    }
  }

  return {
    totalIncome,
    totalExpense,
    netCashflow: totalIncome - totalExpense,
    incomeCount,
    expenseCount,
    transferCount,
  };
}

/**
 * Aggregates valid posted expenses (or income) by category within a period.
 */
export function calculateCategoryBreakdown(
  transactions: readonly Transaction[],
  categories: readonly Category[],
  workspaceId: string,
  startDate: string,
  endDate: string,
  type: "expense" | "income" = "expense"
): CategoryBreakdownItem[] {
  const catMap = new Map<string, Category>();
  for (const c of categories) {
    if (c.workspace_id === workspaceId) {
      catMap.set(c.id, c);
    }
  }

  const totals = new Map<string, { total: bigint; count: number }>();
  let grandTotal = BigInt(0);

  for (const tx of transactions) {
    if (!isValidPostedTransaction(tx, workspaceId)) continue;
    if (tx.type !== type || !tx.category_id) continue;
    if (!isWithinRange(tx.transaction_date, startDate, endDate)) continue;

    const amt = parseDecimalToMinor(tx.amount);
    if (amt <= BigInt(0)) continue;

    grandTotal += amt;
    const existing = totals.get(tx.category_id) ?? { total: BigInt(0), count: 0 };
    existing.total += amt;
    existing.count += 1;
    totals.set(tx.category_id, existing);
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [catId, agg] of totals.entries()) {
    const cat = catMap.get(catId);
    items.push({
      categoryId: catId,
      categoryName: cat?.name ?? "Uncategorized",
      icon: cat?.icon ?? "tag",
      total: agg.total,
      count: agg.count,
      percentage: calculatePercent(agg.total, grandTotal),
    });
  }

  items.sort((a, b) => (b.total > a.total ? 1 : b.total < a.total ? -1 : 0));
  return items;
}

/**
 * Produces chronological cashflow buckets (daily or monthly) excluding transfers & voided rows.
 */
export function calculateCashflowSeries(
  transactions: readonly Transaction[],
  workspaceId: string,
  startDate: string,
  endDate: string,
  granularity: "day" | "month" = "day"
): CashflowPoint[] {
  const buckets = new Map<string, { income: bigint; expense: bigint }>();

  for (const tx of transactions) {
    if (!isValidPostedTransaction(tx, workspaceId)) continue;
    if (tx.type === "transfer") continue;
    if (!isWithinRange(tx.transaction_date, startDate, endDate)) continue;

    const key = granularity === "month" ? tx.transaction_date.slice(0, 7) : tx.transaction_date;
    const entry = buckets.get(key) ?? { income: BigInt(0), expense: BigInt(0) };
    const amt = parseDecimalToMinor(tx.amount);

    if (tx.type === "income") {
      entry.income += amt;
    } else if (tx.type === "expense") {
      entry.expense += amt;
    }
    buckets.set(key, entry);
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucket, vals]) => ({
      bucket,
      income: vals.income,
      expense: vals.expense,
      net: vals.income - vals.expense,
    }));
}

/**
 * Evaluates budget utilization strictly against posted expense transactions
 * inside each budget's date range and workspace. Transfers and voided rows are excluded.
 */
export function calculateBudgetProgress(
  budgets: readonly Budget[],
  transactions: readonly Transaction[],
  categories: readonly Category[],
  workspaceId: string
): BudgetProgressItem[] {
  const catNameMap = new Map<string, string>();
  for (const c of categories) {
    if (c.workspace_id === workspaceId) {
      catNameMap.set(c.id, c.name);
    }
  }

  const validExpenses = transactions.filter(
    (tx) => isValidPostedTransaction(tx, workspaceId) && tx.type === "expense"
  );

  return budgets
    .filter((b) => b.workspace_id === workspaceId)
    .map((b) => {
      const budgetAmount = parseDecimalToMinor(b.amount);
      let spentAmount = BigInt(0);

      for (const tx of validExpenses) {
        if (!isWithinRange(tx.transaction_date, b.start_date, b.end_date)) continue;
        if (b.category_id !== null && tx.category_id !== b.category_id) continue;
        spentAmount += parseDecimalToMinor(tx.amount);
      }

      const remainingAmount = budgetAmount - spentAmount;
      const percentUsed = calculatePercent(spentAmount, budgetAmount);
      const status: BudgetProgressItem["status"] =
        spentAmount > budgetAmount
          ? "exceeded"
          : percentUsed >= 80
            ? "warning"
            : "safe";

      return {
        budgetId: b.id,
        categoryId: b.category_id,
        categoryName: b.category_id ? (catNameMap.get(b.category_id) ?? null) : null,
        periodType: b.period_type,
        startDate: b.start_date,
        endDate: b.end_date,
        budgetAmount,
        spentAmount,
        remainingAmount,
        percentUsed,
        status,
      };
    });
}

/**
 * Compares two periods cleanly for reporting.
 */
export function calculatePeriodComparison(
  transactions: readonly Transaction[],
  workspaceId: string,
  currentStart: string,
  currentEnd: string,
  previousStart: string,
  previousEnd: string
): PeriodComparison {
  const current = calculatePeriodSummary(transactions, workspaceId, currentStart, currentEnd);
  const previous = calculatePeriodSummary(transactions, workspaceId, previousStart, previousEnd);

  const incomeDelta = current.totalIncome - previous.totalIncome;
  const expenseDelta = current.totalExpense - previous.totalExpense;
  const netDelta = current.netCashflow - previous.netCashflow;

  return {
    current,
    previous,
    incomeDelta,
    incomeChangePercent:
      previous.totalIncome === BigInt(0)
        ? null
        : calculatePercent(incomeDelta, previous.totalIncome),
    expenseDelta,
    expenseChangePercent:
      previous.totalExpense === BigInt(0)
        ? null
        : calculatePercent(expenseDelta, previous.totalExpense),
    netDelta,
  };
}
