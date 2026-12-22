"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  accountSchema,
  budgetSchema,
  categorySchema,
  parsePositiveAmountDecimal,
  parseSignedAmountDecimal,
  transactionSchema,
} from "@/lib/validations/schemas";
import type { ActionResult } from "@/actions/auth";
import type {
  AccountType,
  BudgetPeriodType,
  CategoryType,
  Locale,
  TransactionStatus,
  TransactionType,
} from "@/types/database";

async function assertMembership(workspaceId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { supabase, user: null, error: "Autentikasi diperlukan." };
  }

  const { data: member } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!member) {
    return { supabase, user: null, error: "Anda bukan anggota workspace aktif." };
  }

  return { supabase, user, error: null };
}

function revalidateLedgerPages(locale: Locale) {
  revalidatePath(`/${locale}/dashboard`);
  revalidatePath(`/${locale}/transactions`);
  revalidatePath(`/${locale}/accounts`);
  revalidatePath(`/${locale}/categories`);
  revalidatePath(`/${locale}/budgets`);
  revalidatePath(`/${locale}/reports`);
}

// ============================================================================
// Accounts
// ============================================================================

export async function createAccountAction(
  locale: Locale,
  workspaceId: string,
  payload: { name: string; type: AccountType; openingBalanceInput: string }
): Promise<ActionResult> {
  const parsed = accountSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const openingBalance = parseSignedAmountDecimal(parsed.data.openingBalanceInput, locale);
  if (openingBalance === null) {
    return { ok: false, error: "Format saldo awal tidak valid." };
  }

  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { error } = await supabase.from("accounts").insert({
    workspace_id: workspaceId,
    name: parsed.data.name,
    type: parsed.data.type,
    opening_balance: openingBalance,
    is_active: true,
  });

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function updateAccountAction(
  locale: Locale,
  workspaceId: string,
  accountId: string,
  payload: {
    name: string;
    type: AccountType;
    openingBalanceInput: string;
    isActive: boolean;
  }
): Promise<ActionResult> {
  const parsed = accountSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const openingBalance = parseSignedAmountDecimal(parsed.data.openingBalanceInput, locale);
  if (openingBalance === null) {
    return { ok: false, error: "Format saldo awal tidak valid." };
  }

  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { error } = await supabase
    .from("accounts")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      opening_balance: openingBalance,
      is_active: payload.isActive,
    })
    .eq("id", accountId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function toggleAccountActiveAction(
  locale: Locale,
  workspaceId: string,
  accountId: string,
  isActive: boolean
): Promise<ActionResult> {
  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { error } = await supabase
    .from("accounts")
    .update({ is_active: isActive })
    .eq("id", accountId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function deleteAccountAction(
  locale: Locale,
  workspaceId: string,
  accountId: string
): Promise<ActionResult> {
  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { count } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .or(`account_id.eq.${accountId},destination_account_id.eq.${accountId}`);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error:
        locale === "en"
          ? "This account has linked transactions. Deactivate it instead of deleting."
          : "Akun ini masih dipakai oleh transaksi. Nonaktifkan akun sebagai gantinya.",
    };
  }

  const { error } = await supabase
    .from("accounts")
    .delete()
    .eq("id", accountId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

// ============================================================================
// Categories
// ============================================================================

export async function createCategoryAction(
  locale: Locale,
  workspaceId: string,
  payload: { name: string; type: CategoryType; icon: string }
): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { error } = await supabase.from("categories").insert({
    workspace_id: workspaceId,
    name: parsed.data.name,
    type: parsed.data.type,
    icon: parsed.data.icon,
    is_archived: false,
  });

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function updateCategoryAction(
  locale: Locale,
  workspaceId: string,
  categoryId: string,
  payload: { name: string; type: CategoryType; icon: string }
): Promise<ActionResult> {
  const parsed = categorySchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { error } = await supabase
    .from("categories")
    .update({
      name: parsed.data.name,
      icon: parsed.data.icon,
    })
    .eq("id", categoryId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function toggleCategoryArchiveAction(
  locale: Locale,
  workspaceId: string,
  categoryId: string,
  isArchived: boolean
): Promise<ActionResult> {
  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { error } = await supabase
    .from("categories")
    .update({ is_archived: isArchived })
    .eq("id", categoryId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function deleteCategoryAction(
  locale: Locale,
  workspaceId: string,
  categoryId: string
): Promise<ActionResult> {
  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const [txCountRes, budgetCountRes] = await Promise.all([
    supabase
      .from("transactions")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("category_id", categoryId),
    supabase
      .from("budgets")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("category_id", categoryId),
  ]);

  if ((txCountRes.count ?? 0) > 0 || (budgetCountRes.count ?? 0) > 0) {
    return {
      ok: false,
      error:
        locale === "en"
          ? "Category is still referenced by transactions or budgets. Archive it instead."
          : "Kategori masih dipakai transaksi atau anggaran. Gunakan fitur Arsipkan.",
    };
  }

  const { error } = await supabase
    .from("categories")
    .delete()
    .eq("id", categoryId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

// ============================================================================
// Transactions (with optional private receipt upload via Supabase Storage)
// ============================================================================

const ALLOWED_RECEIPT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;

export async function saveTransactionAction(
  locale: Locale,
  workspaceId: string,
  formData: FormData,
  transactionId?: string
): Promise<ActionResult> {
  const { supabase, user, error: authErr } = await assertMembership(workspaceId);
  if (authErr || !user) return { ok: false, error: authErr ?? "Autentikasi diperlukan." };

  const type = String(formData.get("type") ?? "expense") as TransactionType;
  const amountInput = String(formData.get("amountInput") ?? "");
  const categoryIdRaw = String(formData.get("categoryId") ?? "").trim();
  const accountId = String(formData.get("accountId") ?? "").trim();
  const destinationAccountIdRaw = String(formData.get("destinationAccountId") ?? "").trim();
  const transactionDate = String(formData.get("transactionDate") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const status = String(formData.get("status") ?? "posted") as TransactionStatus;
  const existingAttachmentPath = String(formData.get("existingAttachmentPath") ?? "").trim() || null;
  const removeAttachment = formData.get("removeAttachment") === "true";

  const parsed = transactionSchema.safeParse({
    type,
    amountInput,
    categoryId: type === "transfer" ? null : categoryIdRaw || null,
    accountId,
    destinationAccountId: type === "transfer" ? destinationAccountIdRaw || null : null,
    transactionDate,
    description,
    status,
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input transaksi tidak valid." };
  }

  const amountDecimal = parsePositiveAmountDecimal(parsed.data.amountInput, locale);
  if (!amountDecimal) {
    return { ok: false, error: "Nominal harus lebih besar dari nol." };
  }

  let attachmentPath: string | null = removeAttachment ? null : existingAttachmentPath;
  const file = formData.get("attachment");

  if (file instanceof File && file.size > 0) {
    if (!ALLOWED_RECEIPT_TYPES.has(file.type)) {
      return {
        ok: false,
        error: "Format lampiran harus JPG, PNG, WebP, atau PDF.",
      };
    }
    if (file.size > MAX_RECEIPT_BYTES) {
      return {
        ok: false,
        error: "Ukuran file lampiran maksimal 5 MB.",
      };
    }

    const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const storagePath = `${workspaceId}/${Date.now()}-${crypto.randomUUID()}.${ext}`;
    const buffer = await file.arrayBuffer();

    const { error: uploadError } = await supabase.storage
      .from("receipts")
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return {
        ok: false,
        error: `Gagal mengunggah bukti transaksi: ${uploadError.message}`,
      };
    }

    if (existingAttachmentPath) {
      await supabase.storage.from("receipts").remove([existingAttachmentPath]);
    }
    attachmentPath = storagePath;
  } else if (removeAttachment && existingAttachmentPath) {
    await supabase.storage.from("receipts").remove([existingAttachmentPath]);
  }

  const recordPayload = {
    workspace_id: workspaceId,
    type: parsed.data.type,
    amount: amountDecimal,
    category_id: parsed.data.type === "transfer" ? null : parsed.data.categoryId,
    account_id: parsed.data.accountId,
    destination_account_id:
      parsed.data.type === "transfer" ? parsed.data.destinationAccountId : null,
    transaction_date: parsed.data.transactionDate,
    description: parsed.data.description,
    attachment_path: attachmentPath,
    status: parsed.data.status,
  };

  if (transactionId) {
    const { error } = await supabase
      .from("transactions")
      .update(recordPayload)
      .eq("id", transactionId)
      .eq("workspace_id", workspaceId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase.from("transactions").insert({
      ...recordPayload,
      created_by: user.id,
    });
    if (error) return { ok: false, error: error.message };
  }

  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function toggleTransactionVoidAction(
  locale: Locale,
  workspaceId: string,
  transactionId: string,
  nextStatus: TransactionStatus
): Promise<ActionResult> {
  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { error } = await supabase
    .from("transactions")
    .update({ status: nextStatus })
    .eq("id", transactionId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function deleteTransactionAction(
  locale: Locale,
  workspaceId: string,
  transactionId: string
): Promise<ActionResult> {
  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { data: existing } = await supabase
    .from("transactions")
    .select("attachment_path")
    .eq("id", transactionId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  const { error } = await supabase
    .from("transactions")
    .delete()
    .eq("id", transactionId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };

  if (existing?.attachment_path) {
    await supabase.storage.from("receipts").remove([existing.attachment_path]);
  }

  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function getReceiptSignedUrlAction(
  workspaceId: string,
  attachmentPath: string
): Promise<ActionResult<{ url: string }>> {
  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  if (!attachmentPath.startsWith(`${workspaceId}/`)) {
    return { ok: false, error: "Akses lampiran tidak valid." };
  }

  const { data, error } = await supabase.storage
    .from("receipts")
    .createSignedUrl(attachmentPath, 120);

  if (error || !data?.signedUrl) {
    return { ok: false, error: error?.message ?? "Gagal membuka lampiran." };
  }

  return { ok: true, data: { url: data.signedUrl } };
}

// ============================================================================
// Budgets
// ============================================================================

export async function saveBudgetAction(
  locale: Locale,
  workspaceId: string,
  payload: {
    categoryId: string | null;
    amountInput: string;
    periodType: BudgetPeriodType;
    startDate: string;
    endDate: string;
  },
  budgetId?: string
): Promise<ActionResult> {
  const parsed = budgetSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input anggaran tidak valid." };
  }

  const amountDecimal = parsePositiveAmountDecimal(parsed.data.amountInput, locale);
  if (!amountDecimal) {
    return { ok: false, error: "Nominal anggaran harus lebih besar dari nol." };
  }

  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const record = {
    workspace_id: workspaceId,
    category_id: parsed.data.categoryId || null,
    amount: amountDecimal,
    period_type: parsed.data.periodType,
    start_date: parsed.data.startDate,
    end_date: parsed.data.endDate,
  };

  if (budgetId) {
    const { error } = await supabase
      .from("budgets")
      .update(record)
      .eq("id", budgetId)
      .eq("workspace_id", workspaceId);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await supabase.from("budgets").insert(record);
    if (error) return { ok: false, error: error.message };
  }

  revalidateLedgerPages(locale);
  return { ok: true };
}

export async function deleteBudgetAction(
  locale: Locale,
  workspaceId: string,
  budgetId: string
): Promise<ActionResult> {
  const { supabase, error: authErr } = await assertMembership(workspaceId);
  if (authErr) return { ok: false, error: authErr };

  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("id", budgetId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidateLedgerPages(locale);
  return { ok: true };
}
