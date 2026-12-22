"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LOCALE_COOKIE, WORKSPACE_COOKIE } from "@/lib/i18n/config";
import { createClient } from "@/lib/supabase/server";
import {
  inviteMemberSchema,
  onboardingWorkspaceSchema,
  parseSignedAmountDecimal,
  profileSchema,
  workspaceSchema,
} from "@/lib/validations/schemas";
import type { ActionResult } from "@/actions/auth";
import type { CurrencyCode, Locale, MemberRole, WorkspaceType } from "@/types/database";

async function setActiveWorkspaceCookie(workspaceId: string) {
  const cookieStore = await cookies();
  cookieStore.set(WORKSPACE_COOKIE, workspaceId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}

export async function createWorkspaceAction(
  locale: Locale,
  payload: {
    name: string;
    type: WorkspaceType;
    currency: CurrencyCode;
    timezone: string;
    initialAccountName?: string;
    initialAccountType?: "cash" | "bank" | "ewallet" | "business_account" | "other";
    initialBalanceInput?: string;
  }
): Promise<ActionResult<{ workspaceId: string }>> {
  const parsed = onboardingWorkspaceSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  let initialBalance = "0.00";
  if (parsed.data.initialBalanceInput && parsed.data.initialBalanceInput.trim() !== "") {
    const dec = parseSignedAmountDecimal(parsed.data.initialBalanceInput, locale);
    if (dec === null) {
      return { ok: false, error: "Format saldo awal tidak valid." };
    }
    initialBalance = dec;
  }

  const supabase = await createClient();
  const { data: workspaceId, error } = await supabase.rpc("create_workspace_with_defaults", {
    p_name: parsed.data.name,
    p_type: parsed.data.type,
    p_currency: parsed.data.currency,
    p_timezone: parsed.data.timezone,
    p_initial_account_name: parsed.data.initialAccountName?.trim() || null,
    p_initial_account_type: parsed.data.initialAccountType ?? "cash",
    p_initial_balance: initialBalance,
  });

  if (error || !workspaceId) {
    return { ok: false, error: error?.message ?? "Gagal membuat workspace." };
  }

  await setActiveWorkspaceCookie(String(workspaceId));
  revalidatePath(`/${locale}`, "layout");
  return { ok: true, data: { workspaceId: String(workspaceId) } };
}

export async function switchWorkspaceAction(
  locale: Locale,
  workspaceId: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sesi tidak ditemukan." };

  const { data: membership, error } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !membership) {
    return { ok: false, error: "Anda tidak memiliki akses ke workspace tersebut." };
  }

  await setActiveWorkspaceCookie(workspaceId);
  revalidatePath(`/${locale}`, "layout");
  return { ok: true };
}

export async function updateWorkspaceAction(
  locale: Locale,
  workspaceId: string,
  payload: { name: string; type: WorkspaceType; currency: CurrencyCode; timezone: string }
): Promise<ActionResult> {
  const parsed = workspaceSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Autentikasi diperlukan." };

  const { data: member } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (member?.role !== "owner") {
    return { ok: false, error: "Hanya Pemilik workspace yang dapat mengubah pengaturan ini." };
  }

  const { error } = await supabase
    .from("workspaces")
    .update({
      name: parsed.data.name,
      type: parsed.data.type,
      currency: parsed.data.currency,
      timezone: parsed.data.timezone,
    })
    .eq("id", workspaceId);

  if (error) {
    return { ok: false, error: error.message };
  }

  revalidatePath(`/${locale}`, "layout");
  return { ok: true };
}

export async function deleteWorkspaceAction(
  locale: Locale,
  workspaceId: string,
  confirmName: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Autentikasi diperlukan." };

  const { data: ws } = await supabase
    .from("workspaces")
    .select("id, name")
    .eq("id", workspaceId)
    .maybeSingle();

  if (!ws) return { ok: false, error: "Workspace tidak ditemukan." };
  if (confirmName.trim() !== ws.name.trim()) {
    return { ok: false, error: "Nama konfirmasi tidak cocok dengan nama workspace." };
  }

  const { data: member } = await supabase
    .from("workspace_members")
    .select("role")
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (member?.role !== "owner") {
    return { ok: false, error: "Hanya Pemilik workspace yang dapat menghapus workspace." };
  }

  const { error } = await supabase.from("workspaces").delete().eq("id", workspaceId);
  if (error) {
    return { ok: false, error: error.message };
  }

  const cookieStore = await cookies();
  cookieStore.delete(WORKSPACE_COOKIE);
  revalidatePath(`/${locale}`, "layout");
  redirect(`/${locale}/dashboard`);
}

export async function inviteMemberAction(
  locale: Locale,
  workspaceId: string,
  payload: { email: string; role: MemberRole }
): Promise<ActionResult<{ token: string; invitePath: string }>> {
  const parsed = inviteMemberSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("invite_workspace_member", {
    p_workspace_id: workspaceId,
    p_email: parsed.data.email,
    p_role: parsed.data.role,
  });

  if (error || !data || !Array.isArray(data) || data.length === 0) {
    return { ok: false, error: error?.message ?? "Gagal membuat undangan." };
  }

  const row = data[0] as { token: string };
  revalidatePath(`/${locale}/settings`);
  return {
    ok: true,
    data: {
      token: row.token,
      invitePath: `/${locale}/invite/${row.token}`,
    },
  };
}

export async function revokeInvitationAction(
  locale: Locale,
  workspaceId: string,
  invitationId: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspace_invitations")
    .update({ status: "revoked" })
    .eq("id", invitationId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidatePath(`/${locale}/settings`);
  return { ok: true };
}

export async function updateMemberRoleAction(
  locale: Locale,
  workspaceId: string,
  memberId: string,
  newRole: MemberRole
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspace_members")
    .update({ role: newRole })
    .eq("id", memberId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidatePath(`/${locale}/settings`);
  return { ok: true };
}

export async function removeMemberAction(
  locale: Locale,
  workspaceId: string,
  memberId: string
): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("workspace_members")
    .delete()
    .eq("id", memberId)
    .eq("workspace_id", workspaceId);

  if (error) return { ok: false, error: error.message };
  revalidatePath(`/${locale}`, "layout");
  return { ok: true };
}

export async function acceptInvitationAction(
  locale: Locale,
  token: string
): Promise<ActionResult<{ workspaceId: string }>> {
  const supabase = await createClient();
  const { data: workspaceId, error } = await supabase.rpc(
    "accept_workspace_invitation",
    { p_token: token }
  );

  if (error || !workspaceId) {
    return { ok: false, error: error?.message ?? "Gagal menerima undangan." };
  }

  await setActiveWorkspaceCookie(String(workspaceId));
  revalidatePath(`/${locale}`, "layout");
  return { ok: true, data: { workspaceId: String(workspaceId) } };
}

export async function updateProfileAction(
  locale: Locale,
  payload: {
    fullName: string;
    preferredLocale: Locale;
    dateFormat: "dd MMM yyyy" | "dd/MM/yyyy" | "yyyy-MM-dd";
  }
): Promise<ActionResult> {
  const parsed = profileSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Autentikasi diperlukan." };

  const { error } = await supabase
    .from("profiles")
    .upsert({
      id: user.id,
      full_name: parsed.data.fullName,
      email: user.email ?? null,
      preferred_locale: parsed.data.preferredLocale,
      date_format: parsed.data.dateFormat,
    });

  if (error) return { ok: false, error: error.message };

  const cookieStore = await cookies();
  cookieStore.set(LOCALE_COOKIE, parsed.data.preferredLocale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });

  revalidatePath(`/${locale}`, "layout");
  return { ok: true };
}
