import { format, parseISO } from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import type { DateFormatOption, Locale } from "@/types/database";

export function formatDisplayDate(
  isoDate: string,
  locale: Locale = "id",
  pattern: DateFormatOption = "dd MMM yyyy"
): string {
  if (!isoDate) return "";
  try {
    const parsed = parseISO(isoDate);
    return format(parsed, pattern, {
      locale: locale === "en" ? enUS : idLocale,
    });
  } catch {
    return isoDate;
  }
}

export function formatMonthLabel(yearMonth: string, locale: Locale = "id"): string {
  try {
    const parsed = parseISO(`${yearMonth}-01`);
    return format(parsed, "MMM yyyy", {
      locale: locale === "en" ? enUS : idLocale,
    });
  } catch {
    return yearMonth;
  }
}

export function formatShortBucket(bucket: string, locale: Locale = "id"): string {
  if (bucket.length === 7) {
    return formatMonthLabel(bucket, locale);
  }
  try {
    return format(parseISO(bucket), "dd MMM", {
      locale: locale === "en" ? enUS : idLocale,
    });
  } catch {
    return bucket;
  }
}
