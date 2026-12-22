import type { Locale } from "@/types/database";

export const SUPPORTED_LOCALES: readonly Locale[] = ["id", "en"] as const;
export const DEFAULT_LOCALE: Locale = "id";
export const LOCALE_COOKIE = "fintracker_locale";
export const WORKSPACE_COOKIE = "fintracker_workspace_id";

export function isValidLocale(value: string | undefined | null): value is Locale {
  return value === "id" || value === "en";
}

export function normalizeLocale(value: string | undefined | null): Locale {
  return isValidLocale(value) ? value : DEFAULT_LOCALE;
}
