"use client";

import React, { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Calendar } from "lucide-react";
import { Button, Input } from "@/components/ui/primitives";
import type { DateRangePreset } from "@/lib/domain/finance";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types/database";

const PRESETS: DateRangePreset[] = [
  "today",
  "last7days",
  "thisMonth",
  "lastMonth",
  "thisYear",
  "custom",
];

export function PeriodSelector({
  locale,
  activePreset,
  startDate,
  endDate,
}: {
  locale: Locale;
  activePreset: DateRangePreset;
  startDate: string;
  endDate: string;
}) {
  const t = getDictionary(locale);
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [showCustom, setShowCustom] = useState(activePreset === "custom");
  const [fromVal, setFromVal] = useState(startDate);
  const [toVal, setToVal] = useState(endDate);

  function selectPreset(preset: DateRangePreset) {
    if (preset === "custom") {
      setShowCustom(true);
      return;
    }
    setShowCustom(false);
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", preset);
    params.delete("from");
    params.delete("to");
    router.push(`${pathname}?${params.toString()}`);
  }

  function applyCustom(e: React.FormEvent) {
    e.preventDefault();
    if (!fromVal || !toVal) return;
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", "custom");
    params.set("from", fromVal <= toVal ? fromVal : toVal);
    params.set("to", fromVal <= toVal ? toVal : fromVal);
    router.push(`${pathname}?${params.toString()}`);
  }

  return (
    <div className="space-y-3 no-print">
      <div
        role="group"
        aria-label={locale === "en" ? "Date period filter" : "Filter periode tanggal"}
        className="flex flex-wrap items-center gap-1.5"
      >
        {PRESETS.map((preset) => {
          const active =
            (preset === "custom" && showCustom) ||
            (preset !== "custom" && !showCustom && activePreset === preset);
          return (
            <button
              key={preset}
              type="button"
              onClick={() => selectPreset(preset)}
              aria-pressed={active}
              className={cn(
                "ft-btn min-h-10 rounded-lg border px-3 text-xs sm:text-sm font-medium cursor-pointer",
                active
                  ? "border-transparent ft-cta-mint font-semibold"
                  : "border-[var(--ft-border-strong)] bg-[var(--ft-surface)] text-[var(--ft-ink-soft)] hover:bg-[var(--ft-surface-elevated)] hover:text-[var(--ft-ink)]"
              )}
            >
              {t.periods[preset]}
            </button>
          );
        })}
      </div>

      {showCustom && (
        <form
          onSubmit={applyCustom}
          className="flex flex-col sm:flex-row sm:items-end gap-2.5 rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface)] p-3"
        >
          <div className="flex-1">
            <label
              htmlFor="period-from"
              className="block text-xs font-medium text-[var(--ft-ink-muted)] mb-1"
            >
              {t.periods.from}
            </label>
            <Input
              id="period-from"
              type="date"
              value={fromVal}
              onChange={(e) => setFromVal(e.target.value)}
              required
            />
          </div>
          <div className="flex-1">
            <label
              htmlFor="period-to"
              className="block text-xs font-medium text-[var(--ft-ink-muted)] mb-1"
            >
              {t.periods.to}
            </label>
            <Input
              id="period-to"
              type="date"
              value={toVal}
              onChange={(e) => setToVal(e.target.value)}
              required
            />
          </div>
          <Button type="submit" size="md">
            <Calendar className="h-4 w-4" aria-hidden="true" />
            <span>{t.periods.apply}</span>
          </Button>
        </form>
      )}
    </div>
  );
}
