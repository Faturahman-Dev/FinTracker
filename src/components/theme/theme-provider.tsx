"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types/database";

export type ThemePreference = "dark" | "light" | "system";
export type ResolvedTheme = "dark" | "light";

const THEME_KEY = "fintracker_theme";

interface ThemeContextValue {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  setPreference: (next: ThemePreference) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  preference: "dark",
  resolvedTheme: "dark",
  setPreference: () => {},
  toggleTheme: () => {},
});

function subscribeSystemTheme(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mq = window.matchMedia("(prefers-color-scheme: light)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

function getSystemThemeSnapshot(): ResolvedTheme {
  if (typeof window === "undefined") return "dark";
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}

function getSystemThemeServerSnapshot(): ResolvedTheme {
  return "dark";
}

function persistTheme(pref: ThemePreference, resolved: ResolvedTheme) {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-theme", resolved);
  document.documentElement.style.colorScheme = resolved;
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    // Ignore storage restriction
  }
  document.cookie = `${THEME_KEY}=${pref}; path=/; max-age=31536000; samesite=lax`;
}

export function ThemeProvider({
  initialPreference = "dark",
  children,
}: {
  initialPreference?: ThemePreference;
  children: React.ReactNode;
}) {
  const [preference, setPreferenceState] =
    useState<ThemePreference>(initialPreference);
  const systemTheme = useSyncExternalStore(
    subscribeSystemTheme,
    getSystemThemeSnapshot,
    getSystemThemeServerSnapshot
  );

  const resolvedTheme: ResolvedTheme =
    preference === "system" ? systemTheme : preference;

  useEffect(() => {
    persistTheme(preference, resolvedTheme);
  }, [preference, resolvedTheme]);

  function setPreference(next: ThemePreference) {
    setPreferenceState(next);
  }

  function toggleTheme() {
    setPreferenceState((curr) => {
      const currentResolved = curr === "system" ? systemTheme : curr;
      return currentResolved === "dark" ? "light" : "dark";
    });
  }

  return (
    <ThemeContext.Provider
      value={{ preference, resolvedTheme, setPreference, toggleTheme }}
    >
      {children}
      <Toaster
        position="top-right"
        theme={resolvedTheme}
        richColors
        toastOptions={{
          className: "font-sans",
        }}
      />
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeToggleButton({
  locale = "id",
  className,
}: {
  locale?: Locale;
  className?: string;
}) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const label = isDark
    ? locale === "en"
      ? "Switch to Light Mode"
      : "Ubah ke Mode Terang"
    : locale === "en"
      ? "Switch to Dark Mode"
      : "Ubah ke Mode Gelap";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(
        "ft-btn inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-2.5 text-[var(--ft-ink-soft)] hover:text-[var(--ft-ink)] hover:border-[var(--ft-transfer)] cursor-pointer",
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-[#FBBF24] transition-transform duration-300 group-hover:rotate-12" aria-hidden="true" />
      ) : (
        <Moon className="h-4 w-4 text-[#1D63ED] transition-transform duration-300" aria-hidden="true" />
      )}
    </button>
  );
}

export function ThemeSelectorCards({ locale }: { locale: Locale }) {
  const { preference, setPreference } = useTheme();
  const isEn = locale === "en";

  const options: Array<{
    id: ThemePreference;
    title: string;
    desc: string;
    icon: React.ComponentType<{ className?: string }>;
    previewBg: string;
    previewCard: string;
    previewAccent: string;
  }> = [
    {
      id: "dark",
      title: isEn ? "Dark Mode" : "Mode Gelap",
      desc: isEn
        ? "Deep midnight navy surfaces with mint & cyan highlights."
        : "Permukaan midnight navy gelap dengan aksen mint & cyan.",
      icon: Moon,
      previewBg: "#07111F",
      previewCard: "#0E1A2B",
      previewAccent: "#2EE5A8",
    },
    {
      id: "light",
      title: isEn ? "Light Mode" : "Mode Terang",
      desc: isEn
        ? "Crisp bright surfaces tuned for daytime clarity."
        : "Permukaan terang dan bersih untuk kenyamanan siang hari.",
      icon: Sun,
      previewBg: "#F3F7FC",
      previewCard: "#FFFFFF",
      previewAccent: "#0A7355",
    },
    {
      id: "system",
      title: isEn ? "System Default" : "Ikuti Sistem",
      desc: isEn
        ? "Automatically matches your device appearance setting."
        : "Menyesuaikan otomatis dengan tema perangkat Anda.",
      icon: Monitor,
      previewBg: "linear-gradient(135deg, #07111F 50%, #F3F7FC 50%)",
      previewCard: "#1D63ED",
      previewAccent: "#38BDF8",
    },
  ];

  return (
    <div
      role="radiogroup"
      aria-label={isEn ? "Theme appearance" : "Mode tampilan tema"}
      className="grid grid-cols-1 sm:grid-cols-3 gap-3"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const selected = preference === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setPreference(opt.id)}
            className={cn(
              "ft-card-interactive text-left rounded-xl border p-4 space-y-3 cursor-pointer",
              selected
                ? "border-[var(--ft-income)] bg-[var(--ft-nav-active-bg)] ring-1 ring-[var(--ft-income)]"
                : "border-[var(--ft-border)] bg-[var(--ft-surface-alt)] hover:border-[var(--ft-transfer)]"
            )}
          >
            {/* Mini live theme preview swatch */}
            <div
              className="h-12 w-full rounded-lg border border-[var(--ft-border)] p-2 flex items-center justify-between"
              style={{ background: opt.previewBg }}
              aria-hidden="true"
            >
              <span
                className="h-6 w-12 rounded-md border border-white/15"
                style={{ backgroundColor: opt.previewCard }}
              />
              <span
                className="h-3 w-8 rounded-full"
                style={{ backgroundColor: opt.previewAccent }}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Icon
                  className={cn(
                    "h-4 w-4 shrink-0",
                    selected ? "text-[var(--ft-income)]" : "text-[var(--ft-ink-muted)]"
                  )}
                  aria-hidden="true"
                />
                <span className="text-sm font-semibold text-[var(--ft-ink)]">
                  {opt.title}
                </span>
              </div>
              <p className="text-xs text-[var(--ft-ink-muted)] leading-relaxed">
                {opt.desc}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
