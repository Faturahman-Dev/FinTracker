"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Power, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import {
  createAccountAction,
  deleteAccountAction,
  toggleAccountActiveAction,
  updateAccountAction,
} from "@/actions/ledger";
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
import { getDictionary } from "@/lib/i18n/dictionaries";
import { formatInputAmount, formatMoney, minorToDecimalString } from "@/lib/money";
import type { Account, AccountType, CurrencyCode, Locale } from "@/types/database";

export interface AccountSummaryRow {
  account: Account;
  openingBalanceMinor: string;
  currentBalanceMinor: string;
  totalIncomeMinor: string;
  totalExpenseMinor: string;
  transactionCount: number;
}

export function AccountsClient({
  locale,
  workspaceId,
  currency,
  rows,
}: {
  locale: Locale;
  workspaceId: string;
  currency: CurrencyCode;
  rows: AccountSummaryRow[];
}) {
  const t = getDictionary(locale);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AccountSummaryRow | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("cash");
  const [openingBalanceInput, setOpeningBalanceInput] = useState("0");
  const [isActive, setIsActive] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AccountSummaryRow | null>(null);

  const totalActiveBalance = rows
    .filter((r) => r.account.is_active)
    .reduce((acc, r) => acc + BigInt(r.currentBalanceMinor), BigInt(0));

  function openCreate() {
    setEditing(null);
    setName("");
    setType("cash");
    setOpeningBalanceInput("0");
    setIsActive(true);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(row: AccountSummaryRow) {
    setEditing(row);
    setName(row.account.name);
    setType(row.account.type);
    const dec = minorToDecimalString(BigInt(row.openingBalanceMinor));
    const displayVal = locale === "id" ? dec.replace(".", ",") : dec;
    setOpeningBalanceInput(
      displayVal.endsWith(",00") || displayVal.endsWith(".00")
        ? formatInputAmount(displayVal.slice(0, -3), locale)
        : formatInputAmount(displayVal, locale)
    );
    setIsActive(row.account.is_active);
    setFormError(null);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const res = editing
        ? await updateAccountAction(locale, workspaceId, editing.account.id, {
            name,
            type,
            openingBalanceInput,
            isActive,
          })
        : await createAccountAction(locale, workspaceId, {
            name,
            type,
            openingBalanceInput,
          });

      if (!res.ok) {
        setFormError(res.error ?? "Gagal menyimpan akun.");
        return;
      }
      toast.success(
        editing
          ? locale === "en"
            ? "Account updated."
            : "Akun berhasil diperbarui."
          : locale === "en"
            ? "Account created."
            : "Akun baru berhasil dibuat."
      );
      setModalOpen(false);
      router.refresh();
    });
  }

  function handleToggleActive(row: AccountSummaryRow) {
    startTransition(async () => {
      const res = await toggleAccountActiveAction(
        locale,
        workspaceId,
        row.account.id,
        !row.account.is_active
      );
      if (!res.ok) {
        toast.error(res.error ?? "Gagal mengubah status akun.");
        return;
      }
      toast.success(
        row.account.is_active
          ? locale === "en"
            ? "Account deactivated."
            : "Akun dinonaktifkan."
          : locale === "en"
            ? "Account activated."
            : "Akun diaktifkan kembali."
      );
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteAccountAction(locale, workspaceId, deleteTarget.account.id);
      if (!res.ok) {
        toast.error(res.error ?? t.accounts.deleteBlocked);
        setDeleteTarget(null);
        return;
      }
      toast.success(locale === "en" ? "Account deleted." : "Akun dihapus.");
      setDeleteTarget(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ft-ink)]">
            {t.accounts.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--ft-ink-muted)]">{t.accounts.subtitle}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.accounts.addAccount}</span>
        </Button>
      </div>

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--ft-surface-alt)] border-[var(--ft-border-strong)]">
        <div>
          <p className="text-xs font-medium text-[var(--ft-ink-muted)]">{t.dashboard.totalBalance}</p>
          <p className="mt-1 text-2xl sm:text-3xl font-extrabold tabular-money text-[var(--ft-income)]">
            {formatMoney(totalActiveBalance, currency, locale)}
          </p>
        </div>
        <p className="text-xs text-[var(--ft-ink-muted)] max-w-md leading-relaxed">
          {t.accounts.formulaNote}
        </p>
      </Card>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Wallet className="h-5 w-5" aria-hidden="true" />}
          title={t.accounts.emptyTitle}
          description={t.accounts.emptyDesc}
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t.accounts.addAccount}</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {rows.map((row) => {
            const currentMinor = BigInt(row.currentBalanceMinor);
            const openingMinor = BigInt(row.openingBalanceMinor);
            return (
              <Card
                key={row.account.id}
                className={
                  row.account.is_active
                    ? "flex flex-col justify-between gap-4"
                    : "flex flex-col justify-between gap-4 opacity-65 bg-[var(--ft-surface-alt)]"
                }
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-semibold text-[var(--ft-ink)] truncate">
                        {row.account.name}
                      </h2>
                      <Badge tone={row.account.is_active ? "income" : "neutral"}>
                        {row.account.is_active ? t.common.active : t.common.inactive}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-[var(--ft-ink-muted)]">
                      {t.accounts.types[row.account.type]} · {row.transactionCount}{" "}
                      {locale === "en" ? "transactions" : "transaksi"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs text-[var(--ft-ink-muted)]">{t.accounts.currentBalance}</p>
                    <p
                      className={`text-lg font-bold tabular-money ${
                        currentMinor < BigInt(0) ? "text-[var(--ft-expense)]" : "text-[var(--ft-ink)]"
                      }`}
                    >
                      {formatMoney(currentMinor, currency, locale)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--ft-border)] text-xs text-[var(--ft-ink-muted)]">
                  <span>
                    {t.accounts.openingBalance}:{" "}
                    <strong className="tabular-money text-[var(--ft-ink)]">
                      {formatMoney(openingMinor, currency, locale)}
                    </strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => openEdit(row)}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.common.edit}</span>
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggleActive(row)}
                      disabled={isPending}
                    >
                      <Power className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {row.account.is_active
                          ? t.accounts.deactivate
                          : t.accounts.activate}
                      </span>
                    </Button>
                    {row.transactionCount === 0 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setDeleteTarget(row)}
                        aria-label={`${t.common.delete} ${row.account.name}`}
                        className="text-[var(--ft-expense)] hover:bg-[var(--ft-expense-bg)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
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
        title={editing ? t.accounts.editAccount : t.accounts.addAccount}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="acc-name" required>
              {t.common.account}
            </FieldLabel>
            <Input
              id="acc-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                locale === "en"
                  ? "e.g. BCA Business, Cash, GoPay"
                  : "Contoh: Bank BCA, Kas Tunai, GoPay"
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="acc-type">{t.common.type}</FieldLabel>
              <Select
                id="acc-type"
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
              >
                <option value="cash">{t.accounts.types.cash}</option>
                <option value="bank">{t.accounts.types.bank}</option>
                <option value="ewallet">{t.accounts.types.ewallet}</option>
                <option value="business_account">{t.accounts.types.business_account}</option>
                <option value="other">{t.accounts.types.other}</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="acc-opening" required>
                {t.accounts.openingBalance} ({currency})
              </FieldLabel>
              <Input
                id="acc-opening"
                inputMode="decimal"
                className="tabular-money"
                value={openingBalanceInput}
                onChange={(e) =>
                  setOpeningBalanceInput(formatInputAmount(e.target.value, locale))
                }
                required
              />
            </div>
          </div>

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
        title={locale === "en" ? "Delete Account?" : "Hapus Akun?"}
        description={
          locale === "en"
            ? `Delete account "${deleteTarget?.account.name ?? ""}" permanently?`
            : `Hapus akun "${deleteTarget?.account.name ?? ""}" secara permanen?`
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        loading={isPending}
      />
    </div>
  );
}
