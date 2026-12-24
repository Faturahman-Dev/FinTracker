"use client";

import React, { useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Ban,
  Paperclip,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteTransactionAction,
  getReceiptSignedUrlAction,
  saveTransactionAction,
  toggleTransactionVoidAction,
} from "@/actions/ledger";
import { CategoryIcon } from "@/components/ui/category-icon";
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
  Textarea,
} from "@/components/ui/primitives";
import { formatDisplayDate } from "@/lib/formatters/date";
import { getDictionary } from "@/lib/i18n/dictionaries";
import {
  formatInputAmount,
  formatMoney,
  minorToDecimalString,
  parseDecimalToMinor,
} from "@/lib/money";
import { cn } from "@/lib/utils";
import type {
  Account,
  Category,
  CurrencyCode,
  DateFormatOption,
  Locale,
  Transaction,
  TransactionStatus,
  TransactionType,
} from "@/types/database";

const PAGE_SIZE = 15;

export function TransactionsClient({
  locale,
  workspaceId,
  currency,
  dateFormat,
  accounts,
  categories,
  transactions,
  openNewOnMount = false,
}: {
  locale: Locale;
  workspaceId: string;
  currency: CurrencyCode;
  dateFormat: DateFormatOption;
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  openNewOnMount?: boolean;
}) {
  const t = getDictionary(locale);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const submittingRef = useRef(false);

  const [search, setSearch] = useState("");
  const [filterType, setFilterType] = useState<string>("all");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterAccount, setFilterAccount] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<"date_desc" | "date_asc" | "amount_desc" | "amount_asc">(
    "date_desc"
  );
  const [page, setPage] = useState(1);

  const activeAccounts = useMemo(
    () => accounts.filter((a) => a.is_active),
    [accounts]
  );

  const [modalOpen, setModalOpen] = useState(openNewOnMount && activeAccounts.length > 0);
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [txType, setTxType] = useState<TransactionType>("expense");
  const [amountInput, setAmountInput] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [accountId, setAccountId] = useState(activeAccounts[0]?.id ?? "");
  const [destinationAccountId, setDestinationAccountId] = useState(
    activeAccounts[1]?.id ?? ""
  );
  const [transactionDate, setTransactionDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [description, setDescription] = useState("");
  const [txStatus, setTxStatus] = useState<TransactionStatus>("posted");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Transaction | null>(null);

  const accountMap = useMemo(
    () => new Map(accounts.map((a) => [a.id, a])),
    [accounts]
  );
  const categoryMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const availableCategoriesForForm = useMemo(() => {
    if (txType === "transfer") return [];
    return categories.filter(
      (c) =>
        c.type === txType && (!c.is_archived || c.id === editing?.category_id)
    );
  }, [categories, txType, editing]);

  const hasActiveFilters =
    search.trim() !== "" ||
    filterType !== "all" ||
    filterCategory !== "all" ||
    filterAccount !== "all" ||
    filterStatus !== "all" ||
    dateFrom !== "" ||
    dateTo !== "";

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = transactions.filter((tx) => {
      if (filterType !== "all" && tx.type !== filterType) return false;
      if (filterStatus !== "all" && tx.status !== filterStatus) return false;
      if (filterCategory !== "all" && tx.category_id !== filterCategory) return false;
      if (
        filterAccount !== "all" &&
        tx.account_id !== filterAccount &&
        tx.destination_account_id !== filterAccount
      ) {
        return false;
      }
      if (dateFrom && tx.transaction_date < dateFrom) return false;
      if (dateTo && tx.transaction_date > dateTo) return false;
      if (q) {
        const catName = tx.category_id
          ? (categoryMap.get(tx.category_id)?.name ?? "").toLowerCase()
          : "";
        const accName = (accountMap.get(tx.account_id)?.name ?? "").toLowerCase();
        const desc = tx.description.toLowerCase();
        if (!desc.includes(q) && !catName.includes(q) && !accName.includes(q)) {
          return false;
        }
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === "date_desc") {
        const d = b.transaction_date.localeCompare(a.transaction_date);
        return d !== 0 ? d : b.created_at.localeCompare(a.created_at);
      }
      if (sortBy === "date_asc") {
        const d = a.transaction_date.localeCompare(b.transaction_date);
        return d !== 0 ? d : a.created_at.localeCompare(b.created_at);
      }
      const amtA = parseDecimalToMinor(a.amount);
      const amtB = parseDecimalToMinor(b.amount);
      if (sortBy === "amount_desc") return amtB > amtA ? 1 : amtB < amtA ? -1 : 0;
      return amtA > amtB ? 1 : amtA < amtB ? -1 : 0;
    });

    return list;
  }, [
    transactions,
    search,
    filterType,
    filterCategory,
    filterAccount,
    filterStatus,
    dateFrom,
    dateTo,
    sortBy,
    categoryMap,
    accountMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredTransactions.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredTransactions.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  function resetFilters() {
    setSearch("");
    setFilterType("all");
    setFilterCategory("all");
    setFilterAccount("all");
    setFilterStatus("all");
    setDateFrom("");
    setDateTo("");
    setSortBy("date_desc");
    setPage(1);
  }

  function openCreate() {
    if (activeAccounts.length === 0) {
      toast.error(t.accounts.emptyDesc);
      return;
    }
    setEditing(null);
    setTxType("expense");
    setAmountInput("");
    const firstExpCat = categories.find((c) => c.type === "expense" && !c.is_archived);
    setCategoryId(firstExpCat?.id ?? "");
    setAccountId(activeAccounts[0]?.id ?? "");
    setDestinationAccountId(activeAccounts[1]?.id ?? "");
    setTransactionDate(new Date().toISOString().slice(0, 10));
    setDescription("");
    setTxStatus("posted");
    setSelectedFile(null);
    setRemoveAttachment(false);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(tx: Transaction) {
    setEditing(tx);
    setTxType(tx.type);
    const dec = minorToDecimalString(parseDecimalToMinor(tx.amount));
    const displayVal = locale === "id" ? dec.replace(".", ",") : dec;
    setAmountInput(
      displayVal.endsWith(",00") || displayVal.endsWith(".00")
        ? formatInputAmount(displayVal.slice(0, -3), locale)
        : formatInputAmount(displayVal, locale)
    );
    setCategoryId(tx.category_id ?? "");
    setAccountId(tx.account_id);
    setDestinationAccountId(tx.destination_account_id ?? "");
    setTransactionDate(tx.transaction_date);
    setDescription(tx.description);
    setTxStatus(tx.status);
    setSelectedFile(null);
    setRemoveAttachment(false);
    setFormError(null);
    setModalOpen(true);
  }

  function handleTypeSwitch(nextType: TransactionType) {
    setTxType(nextType);
    if (nextType === "transfer") {
      setCategoryId("");
      if (!destinationAccountId || destinationAccountId === accountId) {
        const alt = activeAccounts.find((a) => a.id !== accountId);
        setDestinationAccountId(alt?.id ?? "");
      }
    } else {
      const firstCat = categories.find((c) => c.type === nextType && !c.is_archived);
      setCategoryId(firstCat?.id ?? "");
      setDestinationAccountId("");
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (submittingRef.current || isPending) return;
    setFormError(null);

    const fd = new FormData();
    fd.set("type", txType);
    fd.set("amountInput", amountInput);
    fd.set("categoryId", txType === "transfer" ? "" : categoryId);
    fd.set("accountId", accountId);
    fd.set("destinationAccountId", txType === "transfer" ? destinationAccountId : "");
    fd.set("transactionDate", transactionDate);
    fd.set("description", description);
    fd.set("status", txStatus);
    fd.set("existingAttachmentPath", editing?.attachment_path ?? "");
    fd.set("removeAttachment", removeAttachment ? "true" : "false");
    if (selectedFile) {
      fd.set("attachment", selectedFile);
    }

    submittingRef.current = true;
    startTransition(async () => {
      try {
        const res = await saveTransactionAction(locale, workspaceId, fd, editing?.id);
        if (!res.ok) {
          setFormError(res.error ?? "Gagal menyimpan transaksi.");
          return;
        }
        toast.success(
          editing
            ? locale === "en"
              ? "Transaction updated."
              : "Transaksi berhasil diperbarui."
            : locale === "en"
              ? "Transaction recorded."
              : "Transaksi berhasil dicatat."
        );
        setModalOpen(false);
        router.refresh();
      } finally {
        submittingRef.current = false;
      }
    });
  }

  function handleToggleVoid(tx: Transaction) {
    const nextStatus: TransactionStatus = tx.status === "posted" ? "voided" : "posted";
    startTransition(async () => {
      const res = await toggleTransactionVoidAction(locale, workspaceId, tx.id, nextStatus);
      if (!res.ok) {
        toast.error(res.error ?? "Gagal mengubah status transaksi.");
        return;
      }
      toast.success(
        nextStatus === "voided"
          ? locale === "en"
            ? "Transaction voided."
            : "Transaksi dibatalkan."
          : locale === "en"
            ? "Transaction restored."
            : "Transaksi diaktifkan kembali."
      );
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteTransactionAction(locale, workspaceId, deleteTarget.id);
      if (!res.ok) {
        toast.error(res.error ?? "Gagal menghapus transaksi.");
        setDeleteTarget(null);
        return;
      }
      toast.success(locale === "en" ? "Transaction deleted." : "Transaksi dihapus.");
      setDeleteTarget(null);
      router.refresh();
    });
  }

  function handleOpenAttachment(path: string) {
    startTransition(async () => {
      const res = await getReceiptSignedUrlAction(workspaceId, path);
      if (!res.ok || !res.data?.url) {
        toast.error(res.error ?? "Gagal membuka bukti transaksi.");
        return;
      }
      window.open(res.data.url, "_blank", "noopener,noreferrer");
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ft-ink)]">
            {t.transactions.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--ft-ink-muted)]">{t.transactions.subtitle}</p>
        </div>
        <Button onClick={openCreate} disabled={activeAccounts.length === 0}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.transactions.addTransaction}</span>
        </Button>
      </div>

      {activeAccounts.length === 0 && (
        <Card className="border-[var(--ft-warning-border)] bg-[var(--ft-warning-bg)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[var(--ft-warning)]">{t.accounts.emptyDesc}</p>
          <Link
            href={`/${locale}/accounts`}
            className="inline-flex min-h-10 items-center justify-center rounded-lg ft-cta-mint px-4 text-sm font-semibold shrink-0"
          >
            {t.accounts.addAccount}
          </Link>
        </Card>
      )}

      <Card className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <label htmlFor="tx-search" className="sr-only">
              {t.common.search}
            </label>
            <Search
              className="h-4 w-4 text-[var(--ft-ink-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <Input
              id="tx-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t.transactions.searchPlaceholder}
              className="pl-9"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="tx-filter-type" className="sr-only">
              {t.common.type}
            </label>
            <Select
              id="tx-filter-type"
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">{t.common.all} ({t.common.type})</option>
              <option value="income">{t.transactions.types.income}</option>
              <option value="expense">{t.transactions.types.expense}</option>
              <option value="transfer">{t.transactions.types.transfer}</option>
            </Select>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="tx-filter-cat" className="sr-only">
              {t.common.category}
            </label>
            <Select
              id="tx-filter-cat"
              value={filterCategory}
              onChange={(e) => {
                setFilterCategory(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">{t.common.all} ({t.common.category})</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="tx-filter-acc" className="sr-only">
              {t.common.account}
            </label>
            <Select
              id="tx-filter-acc"
              value={filterAccount}
              onChange={(e) => {
                setFilterAccount(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">{t.common.all} ({t.common.account})</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-3">
            <FieldLabel htmlFor="tx-date-from" className="text-xs">
              {t.periods.from}
            </FieldLabel>
            <Input
              id="tx-date-from"
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="lg:col-span-3">
            <FieldLabel htmlFor="tx-date-to" className="text-xs">
              {t.periods.to}
            </FieldLabel>
            <Input
              id="tx-date-to"
              type="date"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <div className="lg:col-span-2">
            <FieldLabel htmlFor="tx-filter-status" className="text-xs">
              {t.common.status}
            </FieldLabel>
            <Select
              id="tx-filter-status"
              value={filterStatus}
              onChange={(e) => {
                setFilterStatus(e.target.value);
                setPage(1);
              }}
            >
              <option value="all">{t.common.all}</option>
              <option value="posted">{t.transactions.statuses.posted}</option>
              <option value="voided">{t.transactions.statuses.voided}</option>
            </Select>
          </div>
          <div className="lg:col-span-2">
            <FieldLabel htmlFor="tx-sort" className="text-xs">
              {locale === "en" ? "Sort" : "Urutkan"}
            </FieldLabel>
            <Select
              id="tx-sort"
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as "date_desc" | "date_asc" | "amount_desc" | "amount_asc"
                )
              }
            >
              <option value="date_desc">{t.transactions.sortDateDesc}</option>
              <option value="date_asc">{t.transactions.sortDateAsc}</option>
              <option value="amount_desc">{t.transactions.sortAmountDesc}</option>
              <option value="amount_asc">{t.transactions.sortAmountAsc}</option>
            </Select>
          </div>
          <div className="lg:col-span-2">
            {hasActiveFilters && (
              <Button variant="outline" className="w-full" onClick={resetFilters}>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{t.common.reset}</span>
              </Button>
            )}
          </div>
        </div>
      </Card>

      {transactions.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="h-5 w-5" aria-hidden="true" />}
          title={t.transactions.emptyTitle}
          description={t.transactions.emptyDesc}
          action={
            activeAccounts.length > 0 ? (
              <Button onClick={openCreate}>
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{t.transactions.addTransaction}</span>
              </Button>
            ) : undefined
          }
        />
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={<Search className="h-5 w-5" aria-hidden="true" />}
          title={t.transactions.filteredEmptyTitle}
          description={t.transactions.filteredEmptyDesc}
          action={
            <Button variant="outline" onClick={resetFilters}>
              {t.common.reset}
            </Button>
          }
        />
      ) : (
        <Card className="p-0 overflow-hidden" interactive={false}>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--ft-border)] bg-[var(--ft-surface-alt)] text-xs font-semibold text-[var(--ft-ink-muted)]">
                  <th className="py-3 px-4">{t.common.date}</th>
                  <th className="py-3 px-4">{t.common.category} & {t.common.description}</th>
                  <th className="py-3 px-4">{t.common.account}</th>
                  <th className="py-3 px-4">{t.common.status}</th>
                  <th className="py-3 px-4 text-right">{t.common.amount}</th>
                  <th className="py-3 px-4 text-right">{t.common.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--ft-border-subtle)] text-sm">
                {paginated.map((tx) => {
                  const cat = tx.category_id ? categoryMap.get(tx.category_id) : null;
                  const srcAcc = accountMap.get(tx.account_id);
                  const destAcc = tx.destination_account_id
                    ? accountMap.get(tx.destination_account_id)
                    : null;
                  const amtMinor = parseDecimalToMinor(tx.amount);
                  const isVoided = tx.status === "voided";

                  return (
                    <tr
                      key={tx.id}
                      className={cn(
                        "ft-row-interactive",
                        isVoided && "opacity-55"
                      )}
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap text-[var(--ft-ink-muted)] tabular-money">
                        {formatDisplayDate(tx.transaction_date, locale, dateFormat)}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-start gap-2.5">
                          <span
                            className={cn(
                              "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                              tx.type === "income"
                                ? "bg-[var(--ft-income-bg)] text-[var(--ft-income)]"
                                : tx.type === "expense"
                                  ? "bg-[var(--ft-expense-bg)] text-[var(--ft-expense)]"
                                  : "bg-[var(--ft-transfer-bg)] text-[var(--ft-transfer)]"
                            )}
                          >
                            {tx.type === "transfer" ? (
                              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <CategoryIcon name={cat?.icon ?? "tag"} className="h-4 w-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <p className={cn("font-medium text-[var(--ft-ink)]", isVoided && "line-through")}>
                              {tx.type === "transfer"
                                ? t.transactions.types.transfer
                                : (cat?.name ?? "-")}
                            </p>
                            {tx.description && (
                              <p className="text-xs text-[var(--ft-ink-muted)] truncate max-w-xs">
                                {tx.description}
                              </p>
                            )}
                            {tx.attachment_path && (
                              <button
                                type="button"
                                onClick={() => handleOpenAttachment(tx.attachment_path!)}
                                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[var(--ft-transfer)] hover:underline cursor-pointer"
                              >
                                <Paperclip className="h-3 w-3" aria-hidden="true" />
                                <span>{t.transactions.viewAttachment}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--ft-ink-soft)]">
                        {tx.type === "transfer"
                          ? `${srcAcc?.name ?? "-"} -> ${destAcc?.name ?? "-"}`
                          : (srcAcc?.name ?? "-")}
                      </td>
                      <td className="py-3.5 px-4">
                        <Badge tone={isVoided ? "neutral" : tx.type}>
                          {isVoided
                            ? t.transactions.statuses.voided
                            : t.transactions.types[tx.type]}
                        </Badge>
                      </td>
                      <td
                        className={cn(
                          "py-3.5 px-4 text-right font-semibold tabular-money whitespace-nowrap",
                          isVoided
                            ? "text-[var(--ft-ink-muted)] line-through"
                            : tx.type === "income"
                              ? "text-[var(--ft-income)]"
                              : tx.type === "expense"
                                ? "text-[var(--ft-expense)]"
                                : "text-[var(--ft-transfer)]"
                        )}
                      >
                        {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                        {formatMoney(amtMinor, currency, locale)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEdit(tx)}
                            aria-label={t.common.edit}
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleToggleVoid(tx)}
                            disabled={isPending}
                            title={
                              isVoided
                                ? t.transactions.restoreAction
                                : t.transactions.voidAction
                            }
                            aria-label={
                              isVoided
                                ? t.transactions.restoreAction
                                : t.transactions.voidAction
                            }
                          >
                            {isVoided ? (
                              <RotateCcw className="h-4 w-4" aria-hidden="true" />
                            ) : (
                              <Ban className="h-4 w-4" aria-hidden="true" />
                            )}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setDeleteTarget(tx)}
                            aria-label={t.common.delete}
                            className="text-[var(--ft-expense)] hover:bg-[var(--ft-expense-bg)]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-[var(--ft-border-subtle)]">
            {paginated.map((tx) => {
              const cat = tx.category_id ? categoryMap.get(tx.category_id) : null;
              const srcAcc = accountMap.get(tx.account_id);
              const destAcc = tx.destination_account_id
                ? accountMap.get(tx.destination_account_id)
                : null;
              const amtMinor = parseDecimalToMinor(tx.amount);
              const isVoided = tx.status === "voided";

              return (
                <div key={tx.id} className={cn("p-4 space-y-2.5", isVoided && "opacity-60")}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className={cn("text-sm font-semibold text-[var(--ft-ink)]", isVoided && "line-through")}>
                        {tx.type === "transfer"
                          ? t.transactions.types.transfer
                          : (cat?.name ?? "-")}
                      </p>
                      <p className="text-xs text-[var(--ft-ink-muted)]">
                        {formatDisplayDate(tx.transaction_date, locale, dateFormat)} ·{" "}
                        {tx.type === "transfer"
                          ? `${srcAcc?.name ?? "-"} -> ${destAcc?.name ?? "-"}`
                          : (srcAcc?.name ?? "-")}
                      </p>
                    </div>
                    <p
                      className={cn(
                        "text-sm font-bold tabular-money shrink-0",
                        isVoided
                          ? "text-[var(--ft-ink-muted)] line-through"
                          : tx.type === "income"
                            ? "text-[var(--ft-income)]"
                            : tx.type === "expense"
                              ? "text-[var(--ft-expense)]"
                              : "text-[var(--ft-transfer)]"
                      )}
                    >
                      {tx.type === "income" ? "+" : tx.type === "expense" ? "-" : ""}
                      {formatMoney(amtMinor, currency, locale)}
                    </p>
                  </div>

                  {tx.description && (
                    <p className="text-xs text-[var(--ft-ink-muted)]">{tx.description}</p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-2">
                      <Badge tone={isVoided ? "neutral" : tx.type}>
                        {isVoided
                          ? t.transactions.statuses.voided
                          : t.transactions.types[tx.type]}
                      </Badge>
                      {tx.attachment_path && (
                        <button
                          type="button"
                          onClick={() => handleOpenAttachment(tx.attachment_path!)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[var(--ft-transfer)] underline cursor-pointer"
                        >
                          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.transactions.viewAttachment}</span>
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="outline" size="sm" onClick={() => openEdit(tx)}>
                        {t.common.edit}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleVoid(tx)}
                        disabled={isPending}
                      >
                        {isVoided ? t.transactions.restoreAction : t.common.cancel}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(tx)}
                        className="text-[var(--ft-expense)]"
                        aria-label={t.common.delete}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-4 border-t border-[var(--ft-border)] bg-[var(--ft-surface-alt)] px-4 py-3 text-sm">
              <span className="text-[var(--ft-ink-muted)]">
                {t.transactions.pageOf
                  .replace("{page}", String(safePage))
                  .replace("{total}", String(totalPages))}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  {t.transactions.previous}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  {t.transactions.next}
                </Button>
              </div>
            </div>
          )}
        </Card>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editing ? t.transactions.editTransaction : t.transactions.addTransaction
        }
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "expense", label: t.transactions.types.expense, icon: ArrowUpRight },
                { id: "income", label: t.transactions.types.income, icon: ArrowDownLeft },
                { id: "transfer", label: t.transactions.types.transfer, icon: ArrowLeftRight },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const selected = txType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleTypeSwitch(opt.id)}
                  className={cn(
                    "min-h-11 flex items-center justify-center gap-1.5 rounded-lg border px-2 text-sm font-medium transition-colors cursor-pointer",
                    selected
                      ? opt.id === "income"
                        ? "border-[var(--ft-income)] bg-[var(--ft-income-bg)] text-[var(--ft-income)]"
                        : opt.id === "expense"
                          ? "border-[var(--ft-expense)] bg-[var(--ft-expense-bg)] text-[var(--ft-expense)]"
                          : "border-[var(--ft-transfer)] bg-[var(--ft-transfer-bg)] text-[var(--ft-transfer)]"
                      : "border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] text-[var(--ft-ink-muted)] hover:text-[var(--ft-ink)]"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          {txType === "transfer" && (
            <p className="rounded-lg border border-[var(--ft-transfer-border)] bg-[var(--ft-transfer-bg)] px-3 py-2 text-xs text-[var(--ft-transfer)]">
              {t.transactions.transferNote}
            </p>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="tx-amount" required>
                {t.common.amount} ({currency})
              </FieldLabel>
              <Input
                id="tx-amount"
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
              <FieldLabel htmlFor="tx-date" required>
                {t.common.date}
              </FieldLabel>
              <Input
                id="tx-date"
                type="date"
                value={transactionDate}
                onChange={(e) => setTransactionDate(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="tx-account" required>
                {txType === "transfer"
                  ? t.transactions.sourceAccount
                  : t.common.account}
              </FieldLabel>
              <Select
                id="tx-account"
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                required
              >
                <option value="" disabled>
                  --
                </option>
                {accounts
                  .filter((a) => a.is_active || a.id === editing?.account_id)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
              </Select>
            </div>

            {txType === "transfer" ? (
              <div>
                <FieldLabel htmlFor="tx-dest-account" required>
                  {t.transactions.destinationAccount}
                </FieldLabel>
                <Select
                  id="tx-dest-account"
                  value={destinationAccountId}
                  onChange={(e) => setDestinationAccountId(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    --
                  </option>
                  {accounts
                    .filter(
                      (a) =>
                        (a.is_active || a.id === editing?.destination_account_id) &&
                        a.id !== accountId
                    )
                    .map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                </Select>
              </div>
            ) : (
              <div>
                <FieldLabel htmlFor="tx-category" required>
                  {t.common.category}
                </FieldLabel>
                <Select
                  id="tx-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  required
                >
                  <option value="" disabled>
                    --
                  </option>
                  {availableCategoriesForForm.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
            )}
          </div>

          <div>
            <FieldLabel htmlFor="tx-desc">{t.common.description}</FieldLabel>
            <Textarea
              id="tx-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={
                locale === "en"
                  ? "Optional note (merchant, invoice no., purpose)"
                  : "Catatan opsional (toko, nomor nota, keterangan)"
              }
            />
          </div>

          <div className="space-y-1.5">
            <FieldLabel htmlFor="tx-file">
              {t.transactions.attachment} ({t.common.optional})
            </FieldLabel>
            <input
              id="tx-file"
              type="file"
              accept="image/jpeg,image/png,image/webp,application/pdf"
              onChange={(e) => {
                setSelectedFile(e.target.files?.[0] ?? null);
                setRemoveAttachment(false);
              }}
              className="block w-full text-sm text-[var(--ft-ink-muted)] file:mr-3 file:rounded-lg file:border file:border-[var(--ft-border-strong)] file:bg-[var(--ft-surface-alt)] file:px-3 file:py-2 file:text-sm file:font-medium file:text-[var(--ft-ink)] hover:file:bg-[var(--ft-surface-elevated)]"
            />
            <p className="text-xs text-[var(--ft-ink-muted)]">{t.transactions.attachmentHint}</p>
            {editing?.attachment_path && !removeAttachment && !selectedFile && (
              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleOpenAttachment(editing.attachment_path!)}
                  className="text-xs font-medium text-[var(--ft-transfer)] underline cursor-pointer"
                >
                  {t.transactions.viewAttachment}
                </button>
                <button
                  type="button"
                  onClick={() => setRemoveAttachment(true)}
                  className="text-xs font-medium text-[var(--ft-expense)] underline cursor-pointer"
                >
                  {t.transactions.removeAttachment}
                </button>
              </div>
            )}
          </div>

          {editing && (
            <div>
              <FieldLabel htmlFor="tx-status">{t.common.status}</FieldLabel>
              <Select
                id="tx-status"
                value={txStatus}
                onChange={(e) => setTxStatus(e.target.value as TransactionStatus)}
              >
                <option value="posted">{t.transactions.statuses.posted}</option>
                <option value="voided">{t.transactions.statuses.voided}</option>
              </Select>
              <p className="mt-1 text-xs text-[var(--ft-ink-muted)]">{t.transactions.voidHint}</p>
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
              {isPending ? t.common.saving : t.common.save}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title={t.transactions.deleteConfirmTitle}
        description={t.transactions.deleteConfirmDesc}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        loading={isPending}
      />
    </div>
  );
}
