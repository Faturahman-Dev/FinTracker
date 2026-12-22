"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { LOCALE_COOKIE, WORKSPACE_COOKIE } from "@/lib/i18n/config";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/schemas";
import type { Locale } from "@/types/database";

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  message?: string;
  data?: T;
}

async function getAppBaseUrl(): Promise<string> {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  try {
    const hdrs = await headers();
    const origin = hdrs.get("origin");
    if (origin) {
      return origin.replace(/\/+$/, "");
    }
    const forwardedHost = hdrs.get("x-forwarded-host") ?? hdrs.get("host");
    if (forwardedHost) {
      const proto =
        hdrs.get("x-forwarded-proto") ??
        (forwardedHost.includes("localhost") || forwardedHost.startsWith("127.")
          ? "http"
          : "https");
      return `${proto}://${forwardedHost}`.replace(/\/+$/, "");
    }
  } catch {
    // Fallback to Vercel env or localhost below
  }

  const vercelProd = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  if (vercelProd) {
    return `https://${vercelProd.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  }

  return "http://localhost:3000";
}

export async function loginAction(
  locale: Locale,
  payload: { email: string; password: string; next?: string }
): Promise<ActionResult> {
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return { ok: false, error: env.error };
  }

  const parsed = loginSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  const safeNext =
    payload.next && payload.next.startsWith("/") && !payload.next.startsWith("//")
      ? payload.next
      : `/${locale}/dashboard`;

  redirect(safeNext);
}

export async function registerAction(
  locale: Locale,
  payload: { fullName: string; email: string; password: string; confirmPassword: string }
): Promise<ActionResult<{ needsEmailConfirmation: boolean }>> {
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return { ok: false, error: env.error };
  }

  const parsed = registerSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Input tidak valid." };
  }

  const baseUrl = await getAppBaseUrl();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.fullName },
      emailRedirectTo: `${baseUrl}/auth/callback?next=/${locale}/onboarding`,
    },
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  if (!data.session) {
    return {
      ok: true,
      data: { needsEmailConfirmation: true },
    };
  }

  redirect(`/${locale}/onboarding`);
}

export async function forgotPasswordAction(
  locale: Locale,
  payload: { email: string }
): Promise<ActionResult> {
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return { ok: false, error: env.error };
  }

  const parsed = forgotPasswordSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Email tidak valid." };
  }

  const baseUrl = await getAppBaseUrl();
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${baseUrl}/auth/callback?next=/${locale}/reset-password`,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  return { ok: true };
}

export async function resetPasswordAction(
  locale: Locale,
  payload: { password: string; confirmPassword: string }
): Promise<ActionResult> {
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return { ok: false, error: env.error };
  }

  const parsed = resetPasswordSchema.safeParse(payload);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Kata sandi tidak valid." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { ok: false, error: error.message };
  }

  redirect(`/${locale}/login?reset=1`);
}

export async function logoutAction(locale: Locale): Promise<void> {
  const env = getSupabaseEnvStatus();
  if (env.configured) {
    const supabase = await createClient();
    await supabase.auth.signOut();
  }
  const cookieStore = await cookies();
  cookieStore.delete(WORKSPACE_COOKIE);
  cookieStore.set(LOCALE_COOKIE, locale, { path: "/", sameSite: "lax" });
  redirect(`/${locale}/login`);
}
