"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  LayoutDashboard,
  PiggyBank,
  Settings,
  Tags,
  UserRound,
  Wallet,
} from "lucide-react";
import { ThemeToggleButton } from "@/components/theme/theme-provider";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Reveal, SpotlightCard } from "@/components/ui/motion-primitives";
import { cn } from "@/lib/utils";
import type { Locale } from "@/types/database";

export function LandingHero({ locale }: { locale: Locale }) {
  const isEn = locale === "en";
  const otherLocale: Locale = isEn ? "id" : "en";
  const [previewMode, setPreviewMode] = useState<"personal" | "business">("personal");

  const previewData =
    previewMode === "personal"
      ? {
          workspaceLabel: isEn ? "Personal Workspace" : "Workspace Pribadi",
          balanceLabel: isEn ? "Active Accounts" : "Akun Aktif",
          accounts: isEn
            ? ["Cash Wallet", "Main Bank", "E-Wallet"]
            : ["Kas Tunai", "Bank Utama", "E-Wallet"],
          incomePct: 76,
          expensePct: 48,
          budgetA: 62,
          budgetB: 38,
          budgetALabel: isEn ? "Food" : "Makanan",
          budgetBLabel: isEn ? "Transport" : "Transport",
        }
      : {
          workspaceLabel: isEn ? "Business Workspace" : "Workspace Bisnis",
          balanceLabel: isEn ? "Business Accounts" : "Rekening Bisnis",
          accounts: isEn
            ? ["Operating Bank", "Petty Cash", "QRIS Settlement"]
            : ["Rekening Bisnis", "Kas Operasional", "Settlement QRIS"],
          incomePct: 86,
          expensePct: 54,
          budgetA: 74,
          budgetB: 45,
          budgetALabel: isEn ? "Operations" : "Operasional",
          budgetBLabel: isEn ? "Equipment" : "Peralatan",
        };

  return (
    <div className="min-h-dvh ft-midnight-backdrop text-[var(--ft-ink)] flex flex-col">
      {/* Top Navigation Bar */}
      <header
        className="sticky top-0 z-30 border-b border-[var(--ft-border)] backdrop-blur-md transition-colors"
        style={{ backgroundColor: "var(--ft-header-bg)" }}
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4">
          <Link href={`/${locale}`} aria-label="FinTracker Home" className="shrink-0">
            <span className="sm:hidden">
              <BrandLogo compact />
            </span>
            <span className="hidden sm:inline-flex">
              <BrandLogo />
            </span>
          </Link>

          <nav
            aria-label="Landing navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--ft-ink-soft)]"
          >
            <a
              href="#features"
              className="transition-colors hover:text-[var(--ft-income)]"
            >
              {isEn ? "Features" : "Fitur"}
            </a>
            <a
              href="#personal"
              className="transition-colors hover:text-[var(--ft-income)]"
            >
              {isEn ? "Personal Finance" : "Keuangan Pribadi"}
            </a>
            <a
              href="#business"
              className="transition-colors hover:text-[var(--ft-income)]"
            >
              {isEn ? "Business" : "Bisnis"}
            </a>
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <ThemeToggleButton locale={locale} />
            <Link
              href={`/${otherLocale}`}
              className="ft-btn inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-2 text-xs font-semibold text-[var(--ft-ink-soft)] hover:text-[var(--ft-ink)] hover:border-[var(--ft-transfer)]"
              aria-label={isEn ? "Ganti ke Bahasa Indonesia" : "Switch to English"}
            >
              {otherLocale.toUpperCase()}
            </Link>
            <Link
              href={`/${locale}/login`}
              className="ft-btn inline-flex min-h-10 items-center justify-center rounded-lg px-2 sm:px-3 text-xs sm:text-sm font-medium text-[var(--ft-ink-soft)] hover:text-[var(--ft-income)] whitespace-nowrap"
            >
              {isEn ? "Log In" : "Masuk"}
            </Link>
            <Link
              href={`/${locale}/register`}
              className="inline-flex min-h-10 items-center justify-center rounded-lg ft-cta-cobalt px-2.5 sm:px-4 text-xs sm:text-sm font-semibold whitespace-nowrap"
            >
              {isEn ? "Sign Up" : "Daftar"}
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
            {/* Hero Copy */}
            <Reveal direction="left" className="lg:col-span-5 space-y-6">
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-[var(--ft-ink)] leading-[1.12]">
                {isEn
                  ? "Master Your Personal & Business Finances in One Place"
                  : "Kelola Keuangan Pribadi & Bisnis dalam Satu Tempat"}
              </h1>
              <p className="text-base sm:text-lg text-[var(--ft-ink-muted)] leading-relaxed">
                {isEn
                  ? "Record income, expenses, and inter-account transfers across isolated workspaces with precision Rupiah accounting, real-time budgets, and clean CSV or PDF reports."
                  : "Catat pemasukan, pengeluaran, dan transfer antar-akun pada ruang pencatatan terpisah dengan perhitungan presisi, pemantauan anggaran, serta laporan CSV dan cetak PDF."}
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href={`/${locale}/register`}
                  className="inline-flex min-h-12 items-center justify-center rounded-lg ft-cta-mint px-6 text-sm sm:text-base font-bold"
                >
                  {isEn ? "Create Free Account" : "Mulai Mencatat Gratis"}
                </Link>
                <Link
                  href={`/${locale}/login`}
                  className="ft-btn inline-flex min-h-12 items-center justify-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-6 text-sm sm:text-base font-semibold text-[var(--ft-ink)] hover:bg-[var(--ft-surface-elevated)]"
                >
                  {isEn ? "Sign In to Workspace" : "Masuk ke Akun"}
                </Link>
              </div>
            </Reveal>

            {/* Interactive Dashboard Preview Window */}
            <Reveal direction="right" delay={100} className="lg:col-span-7">
              <div className="ft-card-interactive rounded-2xl border border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] shadow-2xl overflow-hidden">
                <div className="flex items-center justify-between gap-3 border-b border-[var(--ft-border)] bg-[var(--ft-surface)] px-4 py-2.5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FF5F56]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#FFBD2E]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#27C93F]" />
                  </div>
                  <span className="rounded-md border border-[var(--ft-border)] bg-[var(--ft-canvas)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--ft-ink-muted)]">
                    {isEn
                      ? "Interactive UI Preview (Sample Layout)"
                      : "Pratinjau Antarmuka (Tata Letak Contoh)"}
                  </span>
                  <div className="w-10 hidden sm:block" />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 min-h-[340px]">
                  {/* Mini Sidebar */}
                  <div className="hidden sm:flex sm:col-span-3 flex-col justify-between border-r border-[var(--ft-border)] bg-[var(--ft-sidebar)] p-3">
                    <div className="space-y-3">
                      <BrandLogo compact className="px-1" />
                      <div className="space-y-1 text-xs">
                        {[
                          { icon: LayoutDashboard, label: "Dashboard", active: true },
                          { icon: ArrowLeftRight, label: isEn ? "Transactions" : "Transaksi", active: false },
                          { icon: PiggyBank, label: isEn ? "Budgets" : "Anggaran", active: false },
                          { icon: Tags, label: isEn ? "Categories" : "Kategori", active: false },
                          { icon: Wallet, label: isEn ? "Accounts" : "Dompet", active: false },
                          { icon: BarChart3, label: isEn ? "Reports" : "Laporan", active: false },
                        ].map((row) => {
                          const Icon = row.icon;
                          return (
                            <div
                              key={row.label}
                              className={cn(
                                "flex items-center gap-2 rounded-md px-2 py-1.5 transition-colors",
                                row.active
                                  ? "bg-[var(--ft-nav-active-bg)] text-[var(--ft-income)] font-semibold"
                                  : "text-[var(--ft-ink-muted)]"
                              )}
                            >
                              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{row.label}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 px-2 py-1.5 text-xs text-[var(--ft-ink-muted)]">
                      <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{isEn ? "Settings" : "Pengaturan"}</span>
                    </div>
                  </div>

                  {/* Mini Dashboard Body */}
                  <div className="sm:col-span-9 p-4 space-y-3.5 bg-[var(--ft-canvas)]">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--ft-border)]">
                      <div>
                        <p className="text-[11px] text-[var(--ft-ink-muted)]">
                          {previewData.workspaceLabel}
                        </p>
                        <p className="text-sm font-bold text-[var(--ft-ink)]">
                          {isEn ? "Dashboard" : "Ringkasan Keuangan"}
                        </p>
                      </div>

                      <div
                        role="group"
                        aria-label={isEn ? "Preview workspace mode" : "Mode pratinjau workspace"}
                        className="inline-flex items-center rounded-full border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] p-0.5 text-xs"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewMode("personal")}
                          aria-pressed={previewMode === "personal"}
                          className={cn(
                            "rounded-full px-3 py-1 font-medium transition-all cursor-pointer",
                            previewMode === "personal"
                              ? "ft-cta-mint"
                              : "text-[var(--ft-ink-muted)] hover:text-[var(--ft-ink)]"
                          )}
                        >
                          {isEn ? "Personal" : "Pribadi"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewMode("business")}
                          aria-pressed={previewMode === "business"}
                          className={cn(
                            "rounded-full px-3 py-1 font-medium transition-all cursor-pointer",
                            previewMode === "business"
                              ? "ft-cta-cobalt"
                              : "text-[var(--ft-ink-muted)] hover:text-[var(--ft-ink)]"
                          )}
                        >
                          {isEn ? "Business" : "Bisnis"}
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-7 rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface)] p-3 transition-colors">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs font-semibold text-[var(--ft-ink)]">
                            {isEn ? "Cash Flow Trend" : "Tren Arus Kas"}
                          </span>
                          <span className="text-[10px] text-[var(--ft-income)] font-medium">
                            {isEn ? "Live on sign in" : "Aktif setelah masuk"}
                          </span>
                        </div>
                        <svg
                          viewBox="0 0 280 96"
                          className="w-full h-24"
                          role="img"
                          aria-label={
                            isEn
                              ? "Illustrative dual curve cashflow chart"
                              : "Ilustrasi grafik tren arus kas"
                          }
                        >
                          <defs>
                            <linearGradient id="ftPreviewMint" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#10B981" stopOpacity="0.34" />
                              <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
                            </linearGradient>
                            <linearGradient id="ftPreviewBlue" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.28" />
                              <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
                            </linearGradient>
                          </defs>
                          <line x1="0" y1="24" x2="280" y2="24" stroke="var(--ft-grid)" strokeDasharray="3 3" />
                          <line x1="0" y1="54" x2="280" y2="54" stroke="var(--ft-grid)" strokeDasharray="3 3" />
                          <line x1="0" y1="84" x2="280" y2="84" stroke="var(--ft-grid)" />
                          <path
                            d={
                              previewMode === "personal"
                                ? "M0,78 C35,72 55,58 95,62 C135,66 160,34 205,40 C240,44 260,22 280,14 L280,90 L0,90 Z"
                                : "M0,80 C40,62 75,45 115,48 C155,52 185,20 225,28 C250,32 265,16 280,10 L280,90 L0,90 Z"
                            }
                            fill="url(#ftPreviewMint)"
                          />
                          <path
                            d={
                              previewMode === "personal"
                                ? "M0,78 C35,72 55,58 95,62 C135,66 160,34 205,40 C240,44 260,22 280,14"
                                : "M0,80 C40,62 75,45 115,48 C155,52 185,20 225,28 C250,32 265,16 280,10"
                            }
                            fill="none"
                            stroke="var(--ft-income)"
                            strokeWidth="2.5"
                          />
                          <path
                            d={
                              previewMode === "personal"
                                ? "M0,84 C40,78 70,74 110,70 C150,66 185,54 225,58 C252,60 265,46 280,42 L280,90 L0,90 Z"
                                : "M0,84 C35,76 70,66 115,62 C160,58 195,46 235,50 C258,52 268,38 280,34 L280,90 L0,90 Z"
                            }
                            fill="url(#ftPreviewBlue)"
                          />
                          <path
                            d={
                              previewMode === "personal"
                                ? "M0,84 C40,78 70,74 110,70 C150,66 185,54 225,58 C252,60 265,46 280,42"
                                : "M0,84 C35,76 70,66 115,62 C160,58 195,46 235,50 C258,52 268,38 280,34"
                            }
                            fill="none"
                            stroke="var(--ft-transfer)"
                            strokeWidth="2"
                          />
                        </svg>
                      </div>

                      <div className="sm:col-span-5 rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface)] p-3 flex flex-col justify-between gap-2.5">
                        <span className="text-xs font-semibold text-[var(--ft-ink)]">
                          {isEn ? "Income & Expenses" : "Pemasukan & Pengeluaran"}
                        </span>
                        <div className="space-y-2">
                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="text-[var(--ft-ink-muted)]">
                                {isEn ? "Income" : "Pemasukan"}
                              </span>
                              <span className="text-[var(--ft-income)] font-medium">IDR</span>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--ft-surface-elevated)] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500 ease-out"
                                style={{
                                  width: `${previewData.incomePct}%`,
                                  background: "linear-gradient(90deg, #2EE5A8, #38BDF8)",
                                }}
                              />
                            </div>
                          </div>
                          <div>
                            <div className="flex justify-between text-[11px] mb-1">
                              <span className="text-[var(--ft-ink-muted)]">
                                {isEn ? "Expenses" : "Pengeluaran"}
                              </span>
                              <span className="text-[var(--ft-expense)] font-medium">IDR</span>
                            </div>
                            <div className="h-2 rounded-full bg-[var(--ft-surface-elevated)] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500 ease-out"
                                style={{
                                  width: `${previewData.expensePct}%`,
                                  background: "linear-gradient(90deg, #FF7B89, #FBBF24)",
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                      <div className="sm:col-span-6 rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface)] p-3 space-y-2">
                        <p className="text-xs font-semibold text-[var(--ft-ink)]">
                          {previewData.balanceLabel}
                        </p>
                        <div className="space-y-1.5">
                          {previewData.accounts.map((acc) => (
                            <div
                              key={acc}
                              className="ft-row-interactive flex items-center justify-between rounded-lg bg-[var(--ft-surface-alt)] px-2.5 py-1.5 text-xs"
                            >
                              <span className="text-[var(--ft-ink-soft)]">{acc}</span>
                              <span className="text-[var(--ft-income)] font-mono text-[11px]">
                                {isEn ? "Synced" : "Tersinkron"}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="sm:col-span-6 rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface)] p-3 space-y-2">
                        <p className="text-xs font-semibold text-[var(--ft-ink)]">
                          {isEn ? "Budget Goals" : "Target Anggaran"}
                        </p>
                        <div className="flex items-center justify-around pt-1">
                          {[
                            {
                              pct: previewData.budgetA,
                              label: previewData.budgetALabel,
                              stroke: "var(--ft-income)",
                            },
                            {
                              pct: previewData.budgetB,
                              label: previewData.budgetBLabel,
                              stroke: "var(--ft-transfer)",
                            },
                          ].map((ring) => {
                            const r = 24;
                            const circ = 2 * Math.PI * r;
                            const offset = circ - (ring.pct / 100) * circ;
                            return (
                              <div key={ring.label} className="flex flex-col items-center gap-1">
                                <div className="relative h-14 w-14 flex items-center justify-center transition-transform duration-200 hover:scale-105">
                                  <svg className="h-14 w-14 -rotate-90" viewBox="0 0 60 60">
                                    <circle
                                      cx="30"
                                      cy="30"
                                      r={r}
                                      fill="none"
                                      stroke="var(--ft-ring-track)"
                                      strokeWidth="5"
                                    />
                                    <circle
                                      cx="30"
                                      cy="30"
                                      r={r}
                                      fill="none"
                                      stroke={ring.stroke}
                                      strokeWidth="5"
                                      strokeLinecap="round"
                                      strokeDasharray={circ}
                                      strokeDashoffset={offset}
                                      className="transition-[stroke-dashoffset] duration-500 ease-out"
                                    />
                                  </svg>
                                  <span className="absolute text-[11px] font-bold text-[var(--ft-ink)] tabular-money">
                                    {ring.pct}%
                                  </span>
                                </div>
                                <span className="text-[11px] text-[var(--ft-ink-muted)]">
                                  {ring.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* Bottom 3 Spotlight Feature Cards with staggered scroll reveal */}
        <section
          id="features"
          className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-20"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Reveal delay={0}>
              <SpotlightCard className="h-full space-y-3">
                <div id="personal" className="scroll-mt-24">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--ft-transfer-bg)] text-[var(--ft-transfer)] mb-3">
                    <UserRound className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-bold text-[var(--ft-ink)]">
                    {isEn ? "Personal Tracking" : "Pencatatan Pribadi"}
                  </h2>
                  <p className="mt-2 text-sm text-[var(--ft-ink-muted)] leading-relaxed">
                    {isEn
                      ? "Categorize daily income and expenses across cash, bank, and e-wallet accounts with monthly budget alerts."
                      : "Kelompokkan pemasukan dan pengeluaran harian di dompet tunai, bank, dan e-wallet lengkap dengan batas anggaran bulanan."}
                  </p>
                </div>
              </SpotlightCard>
            </Reveal>

            <Reveal delay={110}>
              <SpotlightCard className="h-full space-y-3">
                <div id="business" className="scroll-mt-24">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--ft-income-bg)] text-[var(--ft-income)] mb-3">
                    <Briefcase className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-bold text-[var(--ft-ink)]">
                    {isEn ? "Business & Multi-Workspace" : "Bisnis & Multi-Workspace"}
                  </h2>
                  <p className="mt-2 text-sm text-[var(--ft-ink-muted)] leading-relaxed">
                    {isEn
                      ? "Separate personal, business, and project ledgers with PostgreSQL Row Level Security, member invitations, and receipt uploads."
                      : "Pisahkan pembukuan pribadi, bisnis, dan proyek dengan isolasi RLS, kolaborasi undangan anggota, serta lampiran bukti transaksi."}
                  </p>
                </div>
              </SpotlightCard>
            </Reveal>

            <Reveal delay={220}>
              <SpotlightCard className="h-full space-y-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--ft-transfer-bg)] text-[var(--ft-income)] mb-3">
                  <BarChart3 className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="text-lg font-bold text-[var(--ft-ink)]">
                  {isEn ? "Accurate Cashflow Reports" : "Laporan Arus Kas Akurat"}
                </h2>
                <p className="mt-2 text-sm text-[var(--ft-ink-muted)] leading-relaxed">
                  {isEn
                    ? "Inter-account transfers and voided entries stay cleanly isolated from income and expense totals, ready to export as CSV or print to PDF."
                    : "Transfer antar-akun dan transaksi batal tidak menggelembungkan arus kas, dengan ekspor CSV aman dan tampilan cetak PDF A4."}
                </p>
              </SpotlightCard>
            </Reveal>
          </div>
        </section>
      </main>
    </div>
  );
}
