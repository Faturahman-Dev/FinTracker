"use client";

import React, { useId } from "react";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { toast } from "sonner";
import { useTheme } from "@/components/theme/theme-provider";
import { Card } from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { ThemePreference } from "@/lib/theme";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types/database";

interface ThemeOptionItem {
  value: ThemePreference;
  label: string;
  description: string;
  toastMessage: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
}

function ThemePreviewSwatch({ variant }: { variant: ThemePreference }) {
  if (variant === "light") {
    return (
      <div
        aria-hidden="true"
        className="h-14 w-full rounded-lg border border-[#DFDDD4] bg-[#F6F5F0] p-2 flex flex-col justify-between overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="h-2 w-10 rounded-sm bg-[#115E3F]" />
          <span className="h-2 w-5 rounded-sm bg-[#DFDDD4]" />
        </div>
        <div className="rounded bg-[#FFFFFF] border border-[#DFDDD4] px-2 py-1.5 flex items-center justify-between">
          <span className="h-1.5 w-12 rounded-sm bg-[#17191C]" />
          <span className="h-1.5 w-6 rounded-sm bg-[#115E3F]" />
        </div>
      </div>
    );
  }

  if (variant === "dark") {
    return (
      <div
        aria-hidden="true"
        className="h-14 w-full rounded-lg border border-[#333834] bg-[#121413] p-2 flex flex-col justify-between overflow-hidden"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="h-2 w-10 rounded-sm bg-[#34B87E]" />
          <span className="h-2 w-5 rounded-sm bg-[#333834]" />
        </div>
        <div className="rounded bg-[#1A1D1B] border border-[#333834] px-2 py-1.5 flex items-center justify-between">
          <span className="h-1.5 w-12 rounded-sm bg-[#F3F2EC]" />
          <span className="h-1.5 w-6 rounded-sm bg-[#52D19A]" />
        </div>
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className="h-14 w-full rounded-lg border border-border overflow-hidden grid grid-cols-2"
    >
      <div className="bg-[#F6F5F0] p-2 flex flex-col justify-between border-r border-[#DFDDD4]">
        <span className="h-2 w-7 rounded-sm bg-[#115E3F]" />
        <div className="rounded bg-[#FFFFFF] border border-[#DFDDD4] px-1.5 py-1.5">
          <span className="block h-1.5 w-8 rounded-sm bg-[#17191C]" />
        </div>
      </div>
      <div className="bg-[#121413] p-2 flex flex-col justify-between">
        <span className="h-2 w-7 rounded-sm bg-[#34B87E]" />
        <div className="rounded bg-[#1A1D1B] border border-[#333834] px-1.5 py-1.5">
          <span className="block h-1.5 w-8 rounded-sm bg-[#F3F2EC]" />
        </div>
      </div>
    </div>
  );
}

export function ThemeSelectorCard({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const { theme, setTheme, mounted } = useTheme();
  const headingId = useId();

  const options: ThemeOptionItem[] = [
    {
      value: "light",
      label: t.settings.themeLight,
      description: t.settings.themeLightDesc,
      toastMessage: t.settings.themeSavedLight,
      icon: Sun,
    },
    {
      value: "dark",
      label: t.settings.themeDark,
      description: t.settings.themeDarkDesc,
      toastMessage: t.settings.themeSavedDark,
      icon: Moon,
    },
    {
      value: "system",
      label: t.settings.themeSystem,
      description: t.settings.themeSystemDesc,
      toastMessage: t.settings.themeSavedSystem,
      icon: Monitor,
    },
  ];

  function handleSelect(option: ThemeOptionItem) {
    if (theme === option.value) return;
    setTheme(option.value);
    toast.success(option.toastMessage);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      const next = options[(index + 1) % options.length];
      handleSelect(next);
      const nextEl = document.getElementById(`theme-option-${next.value}`);
      nextEl?.focus();
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      const prev = options[(index - 1 + options.length) % options.length];
      handleSelect(prev);
      const prevEl = document.getElementById(`theme-option-${prev.value}`);
      prevEl?.focus();
    }
  }

  return (
    <Card className="space-y-4">
      <div>
        <h2 id={headingId} className="text-base font-semibold text-ink">
          {t.settings.appearanceSection}
        </h2>
        <p className="mt-1 text-sm text-ink-muted">{t.settings.appearanceDesc}</p>
      </div>

      <div
        role="radiogroup"
        aria-labelledby={headingId}
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        {options.map((opt, idx) => {
          const Icon = opt.icon;
          const selected = mounted ? theme === opt.value : opt.value === "light";
          return (
            <button
              key={opt.value}
              id={`theme-option-${opt.value}`}
              type="button"
              role="radio"
              aria-checked={selected}
              tabIndex={selected ? 0 : -1}
              onClick={() => handleSelect(opt)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={cn(
                "min-h-11 rounded-xl border p-3.5 text-left transition-colors cursor-pointer flex flex-col gap-3",
                selected
                  ? "border-accent bg-accent-soft/60"
                  : "border-border bg-surface hover:bg-surface-raised"
              )}
            >
              <ThemePreviewSwatch variant={opt.value} />

              <div className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-ink">
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0",
                        selected ? "text-accent-text" : "text-ink-muted"
                      )}
                      aria-hidden={true}
                    />
                    <span>{opt.label}</span>
                  </span>
                  {selected && (
                    <span className="inline-flex items-center gap-1 rounded-md border border-accent-soft-border bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent-soft-ink">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>{t.settings.themeActiveLabel}</span>
                    </span>
                  )}
                </div>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {opt.description}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </Card>
  );
}
