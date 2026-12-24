"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { endOfMonth, format, parseISO } from "date-fns";
import {
  AlertTriangle,
  CheckCircle2,
  Pencil,
  PiggyBank,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { deleteBudgetAction, saveBudgetAction } from "@/actions/ledger";
import { BudgetRadialRing } from "@/components/charts/finance-charts";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  FieldError,
  FieldLabel,
  Input,
  Modal,
  Select,
} from "@/components/ui/primitives";
import { formatDisplayDate } from "@/lib/formatters/date";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatInputAmount, formatMoney, minorToDecimalString } from "@/lib/money";
import type {
  BudgetPeriodType,
  Category,
  CurrencyCode,
  DateFormatOption,
  Locale,
} from "@/types/database";

export interface SerializedBudgetProgress {
  budgetId: string;
  categoryId: string | null;
  categoryName: string | null;
  periodType: BudgetPeriodType;
  startDate: string;
  endDate: string;
  budgetAmountMinor: string;
  spentAmountMinor: string;
  remainingAmountMinor: string;
  percentUsed: number;
  status: "safe" | "warning" | "exceeded";
}

export function BudgetsClient({
  locale,
  workspaceId,
  currency,
  dateFormat,
  expenseCategories,
  items,
}: {
  locale: Locale;
  workspaceId: string;
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  expenseCategories: Category[];
  items: SerializedBudgetProgress[];
}) {
  const t = getDictionary(locale);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [categoryId, setCategoryId] = useState<string>("__ALL__");
  const [periodType, setPeriodType] = useState<BudgetPeriodType>("monthly");
  const [monthValue, setMonthValue] = useState(() => new Date().toISOString().slice(0, 7));
  const [startDate, setStartDate] = useState(() => `${new Date().toISOString().slice(0, 7)}-01`);
  const [endDate, setEndDate] = useState(() =>
    format(endOfMonth(new Date()), "yyyy-MM-dd")
  );
  const [amountInput, setAmountInput] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<SerializedBudgetProgress | null>(null);

  function syncMonthDates(ym: string) {
    setMonthValue(ym);
    if (/^\d{4}-\d{2}$/.test(ym)) {
      const start = `${ym}-01`;
      const end = format(endOfMonth(parseISO(start)), "yyyy-MM-dd");
      setStartDate(start);
      setEndDate(end);
    }
  }

  function openCreate() {
    setEditingId(null);
    setCategoryId("__ALL__");
    setPeriodType("monthly");
    syncMonthDates(new Date().toISOString().slice(0, 7));
    setAmountInput("");
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(item: SerializedBudgetProgress) {
    setEditingId(item.budgetId);
    setCategoryId(item.categoryId ?? "__ALL__");
    setPeriodType(item.periodType);
    setMonthValue(item.startDate.slice(0, 7));
    setStartDate(item.startDate);
    setEndDate(item.endDate);
    const dec = minorToDecimalString(BigInt(item.budgetAmountMinor));
    const displayVal = locale === "id" ? dec.replace(".", ",") : dec;
    setAmountInput(
      displayVal.endsWith(",00") || displayVal.endsWith(".00")
        ? formatInputAmount(displayVal.slice(0, -3), locale)
        : formatInputAmount(displayVal, locale)
    );
    setFormError(null);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const res = await saveBudgetAction(
        locale,
        workspaceId,
        {
          categoryId: categoryId === "__ALL__" ? null : categoryId,
          amountInput,
          periodType,
          startDate,
          endDate,
        },
        editingId ?? undefined
      );
      if (!res.ok) {
        setFormError(res.error ?? "Gagal menyimpan anggaran.");
        return;
      }
      toast.success(
        editingId
          ? locale === "en"
            ? "Budget updated."
            : "Anggaran diperbarui."
          : locale === "en"
            ? "Budget created."
            : "Anggaran baru dibuat."
      );
      setModalOpen(false);
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteBudgetAction(locale, workspaceId, deleteTarget.budgetId);
      if (!res.ok) {
        toast.error(res.error ?? "Gagal menghapus anggaran.");
        setDeleteTarget(null);
        return;
      }
      toast.success(locale === "en" ? "Budget deleted." : "Anggaran dihapus.");
      setDeleteTarget(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ft-ink)]">
            {t.budgets.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--ft-ink-muted)]">{t.budgets.subtitle}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.budgets.addBudget}</span>
        </Button>
      </div>

      <p className="rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface-alt)] px-4 py-3 text-xs text-[var(--ft-ink-muted)]">
        {t.budgets.exclusionNote}
      </p>

      {items.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="h-5 w-5" aria-hidden="true" />}
          title={t.budgets.emptyTitle}
          description={t.budgets.emptyDesc}
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t.budgets.addBudget}</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => {
            const budgetMinor = BigInt(item.budgetAmountMinor);
            const spentMinor = BigInt(item.spentAmountMinor);
            const remainingMinor = BigInt(item.remainingAmountMinor);
            const barWidth = Math.min(100, Math.max(0, item.percentUsed));
            const tone =
              item.status === "exceeded"
                ? "expense"
                : item.status === "warning"
                  ? "warning"
                  : "income";
            const statusText =
              item.status === "exceeded"
                ? t.budgets.statusExceeded
                : item.status === "warning"
                  ? t.budgets.statusWarning
                  : t.budgets.statusSafe;

            return (
              <Card key={item.budgetId} className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <BudgetRadialRing
                      percent={item.percentUsed}
                      status={item.status}
                      size={66}
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-semibold text-[var(--ft-ink)] truncate">
                          {item.categoryName ?? t.budgets.allExpenses}
                        </h2>
                        <Badge tone={tone}>
                          {item.status === "safe" ? (
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          <span>{statusText}</span>
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-[var(--ft-ink-muted)]">
                        {formatDisplayDate(item.startDate, locale, dateFormat)} -{" "}
                        {formatDisplayDate(item.endDate, locale, dateFormat)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => openEdit(item)}
                      aria-label={t.common.edit}
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={t.common.delete}
                      className="text-[var(--ft-expense)] hover:bg-[var(--ft-expense-bg)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="h-2 w-full rounded-full bg-[var(--ft-surface-elevated)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${barWidth}%`,
                        background:
                          item.status === "exceeded"
                            ? "var(--ft-expense)"
                            : item.status === "warning"
                              ? "var(--ft-warning)"
                              : "linear-gradient(90deg, #2EE5A8, #38BDF8)",
                      }}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <p className="text-[var(--ft-ink-muted)]">{t.budgets.spent}</p>
                      <p className="font-semibold tabular-money text-[var(--ft-ink)]">
                        {formatMoney(spentMinor, currency, locale)}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[var(--ft-ink-muted)]">{t.budgets.budgetLimit}</p>
                      <p className="font-semibold tabular-money text-[var(--ft-ink)]">
                        {formatMoney(budgetMinor, currency, locale)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-[var(--ft-ink-muted)]">
                        {remainingMinor < BigInt(0)
                          ? t.budgets.exceededBy
                          : t.budgets.remaining}
                      </p>
                      <p
                        className={`font-semibold tabular-money ${
                          remainingMinor < BigInt(0)
                            ? "text-[var(--ft-expense)]"
                            : "text-[var(--ft-income)]"
                        }`}
                      >
                        {formatMoney(
                          remainingMinor < BigInt(0) ? -remainingMinor : remainingMinor,
                          currency,
                          locale
                        )}
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? t.budgets.editBudget : t.budgets.addBudget}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="b-scope">{t.budgets.scope}</FieldLabel>
            <Select
              id="b-scope"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="__ALL__">{t.budgets.allExpenses}</option>
              {expenseCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <FieldLabel htmlFor="b-amount" required>
              {t.budgets.budgetLimit} ({currency})
            </FieldLabel>
            <Input
              id="b-amount"
              inputMode="decimal"
              className="tabular-money text-base font-semibold"
              value={amountInput}
              onChange={(e) =>
                setAmountInput(formatInputAmount(e.target.value, locale))
              }
              placeholder="0"
              required
            />
          </div>

          <div>
            <FieldLabel htmlFor="b-period-type">{t.budgets.periodType}</FieldLabel>
            <Select
              id="b-period-type"
              value={periodType}
              onChange={(e) => {
                const next = e.target.value as BudgetPeriodType;
                setPeriodType(next);
                if (next === "monthly") syncMonthDates(monthValue);
              }}
            >
              <option value="monthly">{t.budgets.monthly}</option>
              <option value="custom">{t.budgets.customRange}</option>
            </Select>
          </div>

          {periodType === "monthly" ? (
            <div>
              <FieldLabel htmlFor="b-month" required>
                {t.budgets.monthLabel}
              </FieldLabel>
              <Input
                id="b-month"
                type="month"
                value={monthValue}
                onChange={(e) => syncMonthDates(e.target.value)}
                required
              />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="b-start" required>
                  {t.periods.from}
                </FieldLabel>
                <Input
                  id="b-start"
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="b-end" required>
                  {t.periods.to}
                </FieldLabel>
                <Input
                  id="b-end"
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  required
                />
              </div>
            </div>
          )}

          <FieldError message={formError} />

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setModalOpen(false)}
              disabled={isPending}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" loading={isPending}>
              {t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={locale === "en" ? "Delete Budget?" : "Hapus Anggaran?"}
        description={
          locale === "en"
            ? "Remove this budget? Your recorded transactions will not be affected."
            : "Hapus anggaran ini? Transaksi yang sudah tercatat tidak akan terpengaruh."
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        loading={isPending}
      />
    </div>
  );
}
