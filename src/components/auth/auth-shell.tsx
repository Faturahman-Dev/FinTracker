import React from "react";
import Link from "next/link";
import { ThemeToggleButton } from "@/components/theme/theme-provider";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Reveal } from "@/components/ui/motion-primitives";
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
  const otherLocale: Locale = locale === "id" ? "en" : "id";

  return (
    <div className="min-h-dvh flex flex-col ft-midnight-backdrop">
      <header className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 flex items-center justify-between gap-3">
        <Link href={`/${locale}`} aria-label="FinTracker Home">
          <BrandLogo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggleButton locale={locale} />
          <Link
            href={`/${otherLocale}${currentSubpath}`}
            className="ft-btn inline-flex min-h-10 items-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-3 text-xs font-semibold text-[var(--ft-ink-soft)] hover:border-[var(--ft-transfer)] hover:text-[var(--ft-ink)]"
          >
            {otherLocale === "en" ? "English (EN)" : "Indonesia (ID)"}
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <Reveal direction="scale" className="w-full max-w-md">
          <div className="ft-card-interactive w-full rounded-2xl border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] p-6 sm:p-8 shadow-2xl">
            <div className="mb-6">
              <h1 className="text-2xl font-bold tracking-tight text-[var(--ft-ink)]">
                {title}
              </h1>
              <p className="mt-1.5 text-sm text-[var(--ft-ink-muted)] leading-relaxed">
                {subtitle}
              </p>
            </div>
            {children}
          </div>
        </Reveal>
      </main>
    </div>
  );
}
