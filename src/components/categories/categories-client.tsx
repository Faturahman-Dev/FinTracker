"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Pencil, Plus, Tags, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  createCategoryAction,
  deleteCategoryAction,
  toggleCategoryArchiveAction,
  updateCategoryAction,
} from "@/actions/ledger";
import { CATEGORY_ICON_OPTIONS, CategoryIcon } from "@/components/ui/category-icon";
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
import { formatMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { Category, CategoryType, CurrencyCode, Locale } from "@/types/database";

export interface CategoryStatsRow {
  category: Category;
  transactionCount: number;
  postedTotalMinor: string;
}

export function CategoriesClient({
  locale,
  workspaceId,
  currency,
  rows,
}: {
  locale: Locale;
  workspaceId: string;
  currency: CurrencyCode;
  rows: CategoryStatsRow[];
}) {
  const t = getDictionary(locale);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const [activeTab, setActiveTab] = useState<CategoryType>("expense");
  const [showArchived, setShowArchived] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState<CategoryType>("expense");
  const [icon, setIcon] = useState("tag");
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CategoryStatsRow | null>(null);

  const filtered = rows.filter(
    (r) => r.category.type === activeTab && (showArchived || !r.category.is_archived)
  );

  function openCreate() {
    setEditing(null);
    setName("");
    setType(activeTab);
    setIcon("tag");
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(cat: Category) {
    setEditing(cat);
    setName(cat.name);
    setType(cat.type);
    setIcon(cat.icon);
    setFormError(null);
    setModalOpen(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    startTransition(async () => {
      const res = editing
        ? await updateCategoryAction(locale, workspaceId, editing.id, {
            name,
            type: editing.type,
            icon,
          })
        : await createCategoryAction(locale, workspaceId, {
            name,
            type,
            icon,
          });
      if (!res.ok) {
        setFormError(res.error ?? "Gagal menyimpan kategori.");
        return;
      }
      toast.success(
        editing
          ? locale === "en"
            ? "Category updated."
            : "Kategori diperbarui."
          : locale === "en"
            ? "Category created."
            : "Kategori baru ditambahkan."
      );
      setModalOpen(false);
      router.refresh();
    });
  }

  function handleToggleArchive(cat: Category) {
    startTransition(async () => {
      const res = await toggleCategoryArchiveAction(
        locale,
        workspaceId,
        cat.id,
        !cat.is_archived
      );
      if (!res.ok) {
        toast.error(res.error ?? "Gagal memperbarui arsip kategori.");
        return;
      }
      toast.success(
        cat.is_archived
          ? locale === "en"
            ? "Category restored."
            : "Kategori diaktifkan kembali."
          : locale === "en"
            ? "Category archived."
            : "Kategori diarsipkan."
      );
      router.refresh();
    });
  }

  function handleDelete() {
    if (!deleteTarget) return;
    startTransition(async () => {
      const res = await deleteCategoryAction(locale, workspaceId, deleteTarget.category.id);
      if (!res.ok) {
        toast.error(res.error ?? t.categories.archiveBlocked);
        setDeleteTarget(null);
        return;
      }
      toast.success(locale === "en" ? "Category deleted." : "Kategori dihapus.");
      setDeleteTarget(null);
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--ft-ink)]">
            {t.categories.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--ft-ink-muted)]">{t.categories.subtitle}</p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{t.categories.addCategory}</span>
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label={t.categories.title}
          className="inline-flex rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] p-1 self-start"
        >
          {(["expense", "income"] as const).map((tab) => (
            <button
              key={tab}
              role="tab"
              type="button"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "min-h-10 rounded-md px-4 text-sm font-medium transition-colors cursor-pointer",
                activeTab === tab
                  ? "ft-cta-mint font-semibold"
                  : "text-[var(--ft-ink-muted)] hover:text-[var(--ft-ink)]"
              )}
            >
              {tab === "expense" ? t.categories.expenseTab : t.categories.incomeTab}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-[var(--ft-ink-muted)] cursor-pointer select-none min-h-10">
          <input
            type="checkbox"
            checked={showArchived}
            onChange={(e) => setShowArchived(e.target.checked)}
            className="h-4 w-4 rounded border-[var(--ft-border-strong)] accent-[#10B981]"
          />
          <span>{t.categories.showArchived}</span>
        </label>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={<Tags className="h-5 w-5" aria-hidden="true" />}
          title={t.categories.emptyTitle}
          description={t.categories.emptyDesc}
          action={
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{t.categories.addCategory}</span>
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((row) => (
            <Card
              key={row.category.id}
              className={cn(
                "flex flex-col justify-between gap-4",
                row.category.is_archived && "opacity-65 bg-[var(--ft-surface-alt)]"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={cn(
                      "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
                      row.category.type === "income"
                        ? "bg-[var(--ft-income-bg)] text-[var(--ft-income)]"
                        : "bg-[var(--ft-expense-bg)] text-[var(--ft-expense)]"
                    )}
                  >
                    <CategoryIcon name={row.category.icon} className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-[var(--ft-ink)] truncate">
                      {row.category.name}
                    </h2>
                    <p className="text-xs text-[var(--ft-ink-muted)]">
                      {row.transactionCount} {t.categories.transactionCount.toLowerCase()}
                    </p>
                  </div>
                </div>
                {row.category.is_archived && (
                  <Badge tone="neutral">{t.common.archived}</Badge>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-[var(--ft-border)]">
                <div>
                  <p className="text-[11px] text-[var(--ft-ink-muted)]">{t.categories.totalRecorded}</p>
                  <p className="text-sm font-semibold tabular-money text-[var(--ft-ink)]">
                    {formatMoney(BigInt(row.postedTotalMinor), currency, locale)}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => openEdit(row.category)}
                    aria-label={`${t.common.edit} ${row.category.name}`}
                  >
                    <Pencil className="h-4 w-4" aria-hidden="true" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleArchive(row.category)}
                    disabled={isPending}
                    aria-label={
                      row.category.is_archived
                        ? `${t.common.restore} ${row.category.name}`
                        : `${t.common.archive} ${row.category.name}`
                    }
                  >
                    {row.category.is_archived ? (
                      <ArchiveRestore className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Archive className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Button>
                  {row.transactionCount === 0 && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setDeleteTarget(row)}
                      aria-label={`${t.common.delete} ${row.category.name}`}
                      className="text-[var(--ft-expense)] hover:bg-[var(--ft-expense-bg)]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? t.categories.editCategory : t.categories.addCategory}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <FieldLabel htmlFor="cat-name" required>
              {t.common.category}
            </FieldLabel>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                locale === "en"
                  ? "e.g. Groceries, Consulting"
                  : "Contoh: Bahan Baku, Jasa Konsultasi"
              }
              required
            />
          </div>

          {!editing && (
            <div>
              <FieldLabel htmlFor="cat-type">{t.common.type}</FieldLabel>
              <Select
                id="cat-type"
                value={type}
                onChange={(e) => setType(e.target.value as CategoryType)}
              >
                <option value="expense">{t.categories.expenseTab}</option>
                <option value="income">{t.categories.incomeTab}</option>
              </Select>
            </div>
          )}

          <div>
            <FieldLabel>{t.categories.icon}</FieldLabel>
            <div className="grid grid-cols-6 gap-2">
              {CATEGORY_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIcon(opt.id)}
                  title={opt.label}
                  aria-label={opt.label}
                  className={cn(
                    "min-h-11 flex items-center justify-center rounded-lg border transition-colors cursor-pointer",
                    icon === opt.id
                      ? "border-[var(--ft-income)] bg-[var(--ft-income-bg)] text-[var(--ft-income)]"
                      : "border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] text-[var(--ft-ink-muted)] hover:bg-[var(--ft-surface-elevated)] hover:text-[var(--ft-ink)]"
                  )}
                >
                  <CategoryIcon name={opt.id} className="h-4 w-4" />
                </button>
              ))}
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
        title={locale === "en" ? "Delete Category?" : "Hapus Kategori?"}
        description={
          locale === "en"
            ? `Permanently delete category "${deleteTarget?.category.name ?? ""}"?`
            : `Hapus permanen kategori "${deleteTarget?.category.name ?? ""}"?`
        }
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        loading={isPending}
      />
    </div>
  );
}
