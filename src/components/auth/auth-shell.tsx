import React from "react";
import Link from "next/link";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/types/database";

export function AuthShell({
  locale,
  currentSubpath,
  title,
  subtitle,
  children,
}: {
  locale: Locale;
  currentSubpath: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const t = getDictionary(locale);
  const otherLocale: Locale = locale === "id" ? "en" : "id";

  return (
    <div className="min-h-dvh flex flex-col bg-[#F6F5F0]">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between">
        <Link
          href={`/${locale}/login`}
          className="flex items-center gap-2.5 font-bold text-[#17191C] text-lg tracking-tight"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#115E3F] text-white text-sm font-bold">
            FT
          </span>
          <span>{t.appName}</span>
        </Link>
        <Link
          href={`/${otherLocale}${currentSubpath}`}
          className="inline-flex min-h-10 items-center rounded-lg border border-[#DFDDD4] bg-white px-3 text-xs font-semibold text-[#17191C] hover:bg-[#F1EFE8]"
        >
          {otherLocale === "en" ? "English (EN)" : "Indonesia (ID)"}
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md rounded-xl border border-[#DFDDD4] bg-white p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-bold tracking-tight text-[#17191C]">
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-[#4E535C] leading-relaxed">
              {subtitle}
            </p>
          </div>
          {children}
        </div>
      </main>
    </div>
  );
}
