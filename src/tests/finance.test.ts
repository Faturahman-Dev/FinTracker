import { describe, expect, it } from "vitest";
import {
  formatMoney,
  minorToDecimalString,
  parseDecimalToMinor,
  parseLocalizedMoneyInput,
} from "@/lib/money";
import {
  calculateAccountBalances,
  calculateBudgetProgress,
  calculateCashflowSeries,
  calculateCategoryBreakdown,
  calculatePeriodComparison,
  calculatePeriodSummary,
  resolveDateRange,
} from "@/lib/domain/finance";
import { buildCsvDocument, escapeCsvCell } from "@/lib/formatters/csv";
import type { Account, Budget, Category, Transaction } from "@/types/database";

const WS_A = "11111111-1111-1111-1111-111111111111";
const WS_B = "22222222-2222-2222-2222-222222222222";
const USER_1 = "33333333-3333-3333-3333-333333333333";

const accounts: Account[] = [
  {
    id: "acc-cash",
    workspace_id: WS_A,
    name: "Kas Tunai",
    type: "cash",
    opening_balance: "1000000.00",
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "acc-bank",
    workspace_id: WS_A,
    name: "Bank BCA",
    type: "bank",
    opening_balance: "5000000.00",
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "acc-other-ws",
    workspace_id: WS_B,
    name: "Dompet Workspace B",
    type: "bank",
    opening_balance: "99000000.00",
    is_active: true,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

const categories: Category[] = [
  {
    id: "cat-sales",
    workspace_id: WS_A,
    name: "Penjualan",
    type: "income",
    icon: "store",
    is_archived: false,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "cat-food",
    workspace_id: WS_A,
    name: "Makanan",
    type: "expense",
    icon: "utensils",
    is_archived: false,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "cat-ops",
    workspace_id: WS_A,
    name: "Operasional",
    type: "expense",
    icon: "building-2",
    is_archived: false,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

const transactions: Transaction[] = [
  // Valid income in March 2026
  {
    id: "tx-1",
    workspace_id: WS_A,
    type: "income",
    amount: "2500000.00",
    category_id: "cat-sales",
    account_id: "acc-bank",
    destination_account_id: null,
    transaction_date: "2026-03-05",
    description: "Penjualan harian",
    attachment_path: null,
    status: "posted",
    created_by: USER_1,
    created_at: "2026-03-05T10:00:00Z",
    updated_at: "2026-03-05T10:00:00Z",
  },
  // Valid expense in March 2026
  {
    id: "tx-2",
    workspace_id: WS_A,
    type: "expense",
    amount: "450000.50",
    category_id: "cat-food",
    account_id: "acc-cash",
    destination_account_id: null,
    transaction_date: "2026-03-06",
    description: "Belanja bahan",
    attachment_path: null,
    status: "posted",
    created_by: USER_1,
    created_at: "2026-03-06T10:00:00Z",
    updated_at: "2026-03-06T10:00:00Z",
  },
  // Valid transfer: Bank -> Cash (must NOT count as income or expense!)
  {
    id: "tx-3",
    workspace_id: WS_A,
    type: "transfer",
    amount: "1200000.00",
    category_id: null,
    account_id: "acc-bank",
    destination_account_id: "acc-cash",
    transaction_date: "2026-03-10",
    description: "Tarik tunai ke kas",
    attachment_path: null,
    status: "posted",
    created_by: USER_1,
    created_at: "2026-03-10T10:00:00Z",
    updated_at: "2026-03-10T10:00:00Z",
  },
  // Voided expense (must NOT affect balances, summary, or budgets!)
  {
    id: "tx-4",
    workspace_id: WS_A,
    type: "expense",
    amount: "9999999.00",
    category_id: "cat-ops",
    account_id: "acc-bank",
    destination_account_id: null,
    transaction_date: "2026-03-11",
    description: "Salah input dibatalkan",
    attachment_path: null,
    status: "voided",
    created_by: USER_1,
    created_at: "2026-03-11T10:00:00Z",
    updated_at: "2026-03-11T10:00:00Z",
  },
  // Prior period (February 2026) expense
  {
    id: "tx-5",
    workspace_id: WS_A,
    type: "expense",
    amount: "300000.00",
    category_id: "cat-ops",
    account_id: "acc-bank",
    destination_account_id: null,
    transaction_date: "2026-02-20",
    description: "Listrik Februari",
    attachment_path: null,
    status: "posted",
    created_by: USER_1,
    created_at: "2026-02-20T10:00:00Z",
    updated_at: "2026-02-20T10:00:00Z",
  },
  // Other workspace transaction (must NEVER leak into WS_A!)
  {
    id: "tx-6",
    workspace_id: WS_B,
    type: "income",
    amount: "75000000.00",
    category_id: "cat-sales",
    account_id: "acc-other-ws",
    destination_account_id: null,
    transaction_date: "2026-03-08",
    description: "Transaksi workspace lain",
    attachment_path: null,
    status: "posted",
    created_by: USER_1,
    created_at: "2026-03-08T10:00:00Z",
    updated_at: "2026-03-08T10:00:00Z",
  },
];

describe("Money precision engine", () => {
  it("handles huge Rupiah values beyond Number.MAX_SAFE_INTEGER without rounding drift", () => {
    const a = parseDecimalToMinor("9007199254740991.25");
    const b = parseDecimalToMinor("1000000000000.75");
    const sum = a + b;
    expect(minorToDecimalString(sum)).toBe("9008199254740992.00");
    expect(formatMoney(sum, "IDR", "id")).toBe("Rp 9.008.199.254.740.992");
  });

  it("avoids floating point errors on 0.10 + 0.20", () => {
    const sum = parseDecimalToMinor("0.10") + parseDecimalToMinor("0.20");
    expect(minorToDecimalString(sum)).toBe("0.30");
  });

  it("parses Indonesian and English formatted currency inputs cleanly", () => {
    expect(parseLocalizedMoneyInput("1.250.000", "id")).toBe(BigInt(125000000));
    expect(parseLocalizedMoneyInput("1.250.000,50", "id")).toBe(BigInt(125000050));
    expect(parseLocalizedMoneyInput("Rp 75.500", "id")).toBe(BigInt(7550000));
    expect(parseLocalizedMoneyInput("1,250,000.75", "en")).toBe(BigInt(125000075));
  });
});

describe("Account balances & ledger rules", () => {
  it("computes exact account balances including transfers and excluding voided & other workspaces", () => {
    const balances = calculateAccountBalances(accounts, transactions, WS_A);
    expect(balances).toHaveLength(2);

    const cash = balances.find((b) => b.accountId === "acc-cash")!;
    const bank = balances.find((b) => b.accountId === "acc-bank")!;

    // Cash: 1,000,000 - 450,000.50 + 1,200,000 (transfer in) = 1,749,999.50
    expect(minorToDecimalString(cash.currentBalance)).toBe("1749999.50");
    expect(minorToDecimalString(cash.totalTransferIn)).toBe("1200000.00");

    // Bank: 5,000,000 + 2,500,000 (income) - 300,000 (Feb expense) - 1,200,000 (transfer out) = 6,000,000.00
    // Voided 9,999,999 expense is ignored!
    expect(minorToDecimalString(bank.currentBalance)).toBe("6000000.00");
    expect(minorToDecimalString(bank.totalTransferOut)).toBe("1200000.00");
  });

  it("supports historical asOfDate balance snapshots", () => {
    const febBalances = calculateAccountBalances(accounts, transactions, WS_A, "2026-02-28");
    const bank = febBalances.find((b) => b.accountId === "acc-bank")!;
    // Bank as of Feb 28: 5,000,000 - 300,000 = 4,700,000.00
    expect(minorToDecimalString(bank.currentBalance)).toBe("4700000.00");
  });
});

describe("Period summaries, transfers, and cross-period isolation", () => {
  it("excludes transfers, voided rows, out-of-range dates, and other workspaces from period summary", () => {
    const summary = calculatePeriodSummary(transactions, WS_A, "2026-03-01", "2026-03-31");
    expect(minorToDecimalString(summary.totalIncome)).toBe("2500000.00");
    expect(minorToDecimalString(summary.totalExpense)).toBe("450000.50");
    expect(minorToDecimalString(summary.netCashflow)).toBe("2049999.50");
    expect(summary.transferCount).toBe(1);
  });

  it("calculates category breakdown and cashflow series accurately", () => {
    const breakdown = calculateCategoryBreakdown(
      transactions,
      categories,
      WS_A,
      "2026-03-01",
      "2026-03-31",
      "expense"
    );
    expect(breakdown).toHaveLength(1);
    expect(breakdown[0].categoryName).toBe("Makanan");
    expect(minorToDecimalString(breakdown[0].total)).toBe("450000.50");
    expect(breakdown[0].percentage).toBe(100);

    const series = calculateCashflowSeries(
      transactions,
      WS_A,
      "2026-03-01",
      "2026-03-31",
      "day"
    );
    // Transfer on 2026-03-10 and voided on 2026-03-11 must NOT appear as buckets
    expect(series.map((s) => s.bucket)).toEqual(["2026-03-05", "2026-03-06"]);
  });

  it("compares periods cleanly even when previous income is zero", () => {
    const comparison = calculatePeriodComparison(
      transactions,
      WS_A,
      "2026-03-01",
      "2026-03-31",
      "2026-02-01",
      "2026-02-28"
    );
    expect(comparison.incomeChangePercent).toBeNull();
    expect(minorToDecimalString(comparison.expenseDelta)).toBe("150000.50");
    expect(comparison.expenseChangePercent).toBe(50);
  });

  it("resolves preset date ranges deterministically", () => {
    const ref = new Date("2026-03-15T12:00:00Z");
    const range = resolveDateRange("thisMonth", undefined, undefined, ref);
    expect(range.startDate).toBe("2026-03-01");
    expect(range.endDate).toBe("2026-03-31");
    expect(range.previousStartDate).toBe("2026-02-01");
    expect(range.previousEndDate).toBe("2026-02-28");
  });
});

describe("Budget calculations", () => {
  it("tracks safe, warning (>=80%), and exceeded (>100%) budgets while excluding transfers & voided rows", () => {
    const budgets: Budget[] = [
      {
        id: "b-food-warn",
        workspace_id: WS_A,
        category_id: "cat-food",
        amount: "500000.00", // 450,000.50 / 500,000 = 90% -> warning
        period_type: "monthly",
        start_date: "2026-03-01",
        end_date: "2026-03-31",
        created_at: "2026-03-01T00:00:00Z",
        updated_at: "2026-03-01T00:00:00Z",
      },
      {
        id: "b-food-over",
        workspace_id: WS_A,
        category_id: "cat-food",
        amount: "400000.00", // 450,000.50 > 400,000 -> exceeded
        period_type: "custom",
        start_date: "2026-03-01",
        end_date: "2026-03-15",
        created_at: "2026-03-01T00:00:00Z",
        updated_at: "2026-03-01T00:00:00Z",
      },
      {
        id: "b-global-safe",
        workspace_id: WS_A,
        category_id: null,
        amount: "2000000.00", // 450,000.50 / 2,000,000 = 22.5% -> safe (voided 9.9M & transfer 1.2M excluded!)
        period_type: "monthly",
        start_date: "2026-03-01",
        end_date: "2026-03-31",
        created_at: "2026-03-01T00:00:00Z",
        updated_at: "2026-03-01T00:00:00Z",
      },
    ];

    const progress = calculateBudgetProgress(budgets, transactions, categories, WS_A);
    const warn = progress.find((p) => p.budgetId === "b-food-warn")!;
    const over = progress.find((p) => p.budgetId === "b-food-over")!;
    const safe = progress.find((p) => p.budgetId === "b-global-safe")!;

    expect(warn.status).toBe("warning");
    expect(minorToDecimalString(warn.remainingAmount)).toBe("49999.50");

    expect(over.status).toBe("exceeded");
    expect(minorToDecimalString(over.remainingAmount)).toBe("-50000.50");

    expect(safe.status).toBe("safe");
    expect(minorToDecimalString(safe.spentAmount)).toBe("450000.50");
  });
});

describe("CSV export safety", () => {
  it("escapes formula injection payloads and quotes special characters", () => {
    expect(escapeCsvCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(escapeCsvCell("+1+2")).toBe("'+1+2");
    expect(escapeCsvCell('Catatan, "penting"')).toBe('"Catatan, ""penting"""');

    const csv = buildCsvDocument(["Date", "Note"], [["2026-03-05", "=SUM(A1)"]]);
    expect(csv.startsWith("\uFEFFDate,Note\r\n")).toBe(true);
    expect(csv).toContain("2026-03-05,'=SUM(A1)");
  });
});
