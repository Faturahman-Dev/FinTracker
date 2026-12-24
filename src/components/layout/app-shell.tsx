"use client";

import React, { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  BarChart3,
  Check,
  ChevronDown,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  PiggyBank,
  Plus,
  Settings,
  Tags,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { logoutAction } from "@/actions/auth";
import { createWorkspaceAction, switchWorkspaceAction } from "@/actions/workspace";
import { ThemeToggleButton } from "@/components/theme/theme-provider";
import { BrandLogo } from "@/components/ui/brand-logo";
import {
  Button,
  FieldError,
  FieldLabel,
  Input,
  Modal,
  Select,
} from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";
import type {
  CurrencyCode,
  Locale,
  WorkspaceType,
  WorkspaceWithRole,
} from "@/types/database";

interface AppShellProps {
  locale: Locale;
  userEmail: string;
  userFullName: string;
  workspaces: WorkspaceWithRole[];
  activeWorkspace: WorkspaceWithRole;
  children: React.ReactNode;
}

const TIMEZONE_OPTIONS = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Singapore",
  "UTC",
];

export function AppShell({
  locale,
  userEmail,
  userFullName,
  workspaces,
  activeWorkspace,
  children,
}: AppShellProps) {
  const t = getDictionary(locale);
  const pathname = usePathname();
  const router = useRouter();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const [wsName, setWsName] = useState("");
  const [wsType, setWsType] = useState<WorkspaceType>("personal");
  const [wsCurrency, setWsCurrency] = useState<CurrencyCode>("IDR");
  const [wsTimezone, setWsTimezone] = useState("Asia/Jakarta");
  const [wsError, setWsError] = useState<string | null>(null);

  useEffect(() => {
    if (!mobileMenuOpen && !wsDropdownOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setMobileMenuOpen(false);
        setWsDropdownOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen, wsDropdownOpen]);

  const navItems = [
    { href: `/${locale}/dashboard`, label: t.nav.dashboard, icon: LayoutDashboard },
    { href: `/${locale}/transactions`, label: t.nav.transactions, icon: ArrowLeftRight },
    { href: `/${locale}/budgets`, label: t.nav.budgets, icon: PiggyBank },
    { href: `/${locale}/categories`, label: t.nav.categories, icon: Tags },
    { href: `/${locale}/accounts`, label: t.nav.accounts, icon: Wallet },
    { href: `/${locale}/reports`, label: t.nav.reports, icon: BarChart3 },
    { href: `/${locale}/settings`, label: t.nav.settings, icon: Settings },
  ];

  const mobileBottomItems = [navItems[0], navItems[1], navItems[2], navItems[5]];

  const otherLocale: Locale = locale === "id" ? "en" : "id";
  const switchedLocalePath = pathname.replace(
    new RegExp(`^/${locale}(?=/|$)`),
    `/${otherLocale}`
  );

  function isActiveLink(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  function handleSwitchWorkspace(workspaceId: string) {
    setWsDropdownOpen(false);
    if (workspaceId === activeWorkspace.id) return;
    startTransition(async () => {
      const res = await switchWorkspaceAction(locale, workspaceId);
      if (!res.ok) {
        toast.error(res.error ?? "Gagal mengganti workspace");
        return;
      }
      router.refresh();
    });
  }

  function handleCreateWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setWsError(null);
    if (!wsName.trim()) {
      setWsError(
        locale === "en" ? "Workspace name is required." : "Nama workspace wajib diisi."
      );
      return;
    }

    startTransition(async () => {
      const res = await createWorkspaceAction(locale, {
        name: wsName.trim(),
        type: wsType,
        currency: wsCurrency,
        timezone: wsTimezone,
      });
      if (!res.ok) {
        setWsError(res.error ?? "Gagal membuat workspace.");
        return;
      }
      toast.success(
        locale === "en" ? "Workspace created." : "Workspace baru berhasil dibuat."
      );
      setWsName("");
      setCreateModalOpen(false);
      router.refresh();
    });
  }

  function handleLogout() {
    startTransition(async () => {
      await logoutAction(locale);
    });
  }

  return (
    <div className="min-h-dvh flex flex-col lg:flex-row ft-midnight-backdrop text-[var(--ft-ink)]">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-[var(--ft-border)] bg-[var(--ft-sidebar)] z-30 transition-colors">
        <div className="px-5 py-4 border-b border-[var(--ft-border)]">
          <div className="flex items-center justify-between gap-2">
            <Link href={`/${locale}/dashboard`} aria-label="FinTracker Dashboard">
              <BrandLogo />
            </Link>
          </div>

          <div className="relative mt-4">
            <button
              type="button"
              onClick={() => setWsDropdownOpen((v) => !v)}
              aria-expanded={wsDropdownOpen}
              className="ft-btn w-full min-h-11 flex items-center justify-between gap-2 rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-3 py-2 text-left hover:border-[var(--ft-transfer)] cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-[11px] text-[var(--ft-ink-muted)] truncate">
                  {t.workspace.types[activeWorkspace.type]} · {activeWorkspace.currency}
                </p>
                <p className="text-sm font-semibold text-[var(--ft-ink)] truncate">
                  {activeWorkspace.name}
                </p>
              </div>
              <ChevronDown
                className={cn(
                  "h-4 w-4 text-[var(--ft-ink-muted)] shrink-0 transition-transform duration-200",
                  wsDropdownOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>

            {wsDropdownOpen && (
              <div className="absolute left-0 right-0 mt-1.5 rounded-xl border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] p-1.5 shadow-2xl z-40">
                <p className="px-2.5 py-1 text-xs font-medium text-[var(--ft-ink-muted)]">
                  {t.workspace.switchWorkspace}
                </p>
                <div className="max-h-52 overflow-y-auto space-y-0.5">
                  {workspaces.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      onClick={() => handleSwitchWorkspace(ws.id)}
                      className={cn(
                        "w-full min-h-10 flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-sm transition-colors cursor-pointer",
                        ws.id === activeWorkspace.id
                          ? "bg-[var(--ft-income-bg)] text-[var(--ft-income)] font-semibold"
                          : "text-[var(--ft-ink-soft)] hover:bg-[var(--ft-surface-elevated)] hover:text-[var(--ft-ink)]"
                      )}
                    >
                      <span className="truncate">{ws.name}</span>
                      {ws.id === activeWorkspace.id && (
                        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
                <div className="mt-1.5 pt-1.5 border-t border-[var(--ft-border)]">
                  <button
                    type="button"
                    onClick={() => {
                      setWsDropdownOpen(false);
                      setCreateModalOpen(true);
                    }}
                    className="w-full min-h-10 flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm font-medium text-[var(--ft-transfer)] hover:bg-[var(--ft-transfer-bg)] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    <span>{t.workspace.createWorkspace}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-3 pt-4 pb-2">
          <Link
            href={`/${locale}/transactions?new=1`}
            className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-lg ft-cta-mint px-3 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.quickRecord}</span>
          </Link>
        </div>

        <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "group min-h-11 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-200",
                  active
                    ? "bg-[var(--ft-nav-active-bg)] text-[var(--ft-income)] font-semibold border border-[var(--ft-nav-active-border)]"
                    : "text-[var(--ft-ink-soft)] hover:bg-[var(--ft-surface-elevated)] hover:text-[var(--ft-ink)] hover:translate-x-0.5 border border-transparent"
                )}
              >
                <Icon
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110"
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--ft-border)] p-4 space-y-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--ft-ink)] truncate">
              {userFullName || userEmail}
            </p>
            <p className="text-xs text-[var(--ft-ink-muted)] truncate">{userEmail}</p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="w-full justify-start"
            onClick={handleLogout}
            loading={isPending}
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{t.nav.logout}</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header
        className="no-print lg:hidden sticky top-0 z-30 border-b border-[var(--ft-border)] backdrop-blur-md px-4 py-2.5"
        style={{ backgroundColor: "var(--ft-header-bg)" }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo compact />
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="min-w-0 text-left cursor-pointer"
            >
              <p className="text-sm font-semibold text-[var(--ft-ink)] truncate">
                {activeWorkspace.name}
              </p>
              <p className="text-xs text-[var(--ft-ink-muted)] truncate">
                {t.workspace.types[activeWorkspace.type]} · {activeWorkspace.currency}
              </p>
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <ThemeToggleButton locale={locale} className="min-h-11 min-w-11" />
            <Link
              href={switchedLocalePath}
              className="ft-btn inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-2 text-xs font-semibold text-[var(--ft-ink-soft)]"
            >
              {otherLocale.toUpperCase()}
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="ft-btn inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-3 text-sm font-medium text-[var(--ft-ink)] cursor-pointer"
              aria-label={t.nav.menu}
            >
              <Menu className="h-4 w-4" aria-hidden="true" />
              <span>{t.nav.menu}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Menu */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 lg:hidden flex bg-black/65 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.menu}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-80 max-w-[85vw] bg-[var(--ft-sidebar)] border-r border-[var(--ft-border)] h-full flex flex-col shadow-2xl">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-[var(--ft-border)]">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--ft-ink-muted)] hover:bg-[var(--ft-surface-elevated)] hover:text-[var(--ft-ink)] cursor-pointer"
                aria-label={t.common.close}
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-4 border-b border-[var(--ft-border)] space-y-2">
              <p className="text-xs font-medium text-[var(--ft-ink-muted)]">
                {t.workspace.switchWorkspace}
              </p>
              <div className="space-y-1 max-h-40 overflow-y-auto">
                {workspaces.map((ws) => (
                  <button
                    key={ws.id}
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      handleSwitchWorkspace(ws.id);
                    }}
                    className={cn(
                      "w-full min-h-11 flex items-center justify-between rounded-lg px-3 text-sm cursor-pointer",
                      ws.id === activeWorkspace.id
                        ? "bg-[var(--ft-income-bg)] text-[var(--ft-income)] font-semibold"
                        : "bg-[var(--ft-surface-alt)] text-[var(--ft-ink)]"
                    )}
                  >
                    <span className="truncate">{ws.name}</span>
                    {ws.id === activeWorkspace.id && (
                      <Check className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => {
                  setMobileMenuOpen(false);
                  setCreateModalOpen(true);
                }}
              >
                <FolderKanban className="h-4 w-4" aria-hidden="true" />
                <span>{t.workspace.createWorkspace}</span>
              </Button>
            </div>

            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = isActiveLink(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={cn(
                      "min-h-11 flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                      active
                        ? "bg-[var(--ft-nav-active-bg)] text-[var(--ft-income)] font-semibold"
                        : "text-[var(--ft-ink-soft)] hover:bg-[var(--ft-surface-elevated)]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>

            <div className="p-4 border-t border-[var(--ft-border)] space-y-2">
              <p className="text-xs text-[var(--ft-ink-muted)] truncate">{userEmail}</p>
              <Button
                variant="outline"
                className="w-full"
                onClick={handleLogout}
                loading={isPending}
              >
                <LogOut className="h-4 w-4" aria-hidden="true" />
                <span>{t.nav.logout}</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 min-w-0 flex flex-col">
        <div
          className="no-print hidden lg:flex items-center justify-between gap-4 border-b border-[var(--ft-border)] px-8 h-16 sticky top-0 z-20 backdrop-blur-md transition-colors"
          style={{ backgroundColor: "var(--ft-header-bg)" }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-medium text-[var(--ft-ink-muted)]">
              {t.workspace.types[activeWorkspace.type]}
            </span>
            <span className="text-[var(--ft-border-strong)]">/</span>
            <span className="text-sm font-semibold text-[var(--ft-ink)] truncate">
              {activeWorkspace.name}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {workspaces.length > 1 && (
              <div
                role="group"
                aria-label={t.workspace.switchWorkspace}
                className="inline-flex items-center rounded-full border border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] p-0.5 text-xs"
              >
                {workspaces.slice(0, 3).map((ws) => {
                  const selected = ws.id === activeWorkspace.id;
                  return (
                    <button
                      key={ws.id}
                      type="button"
                      disabled={isPending}
                      onClick={() => handleSwitchWorkspace(ws.id)}
                      aria-pressed={selected}
                      className={cn(
                        "rounded-full px-3 py-1 font-medium transition-all cursor-pointer max-w-[140px] truncate",
                        selected
                          ? "ft-cta-cobalt"
                          : "text-[var(--ft-ink-muted)] hover:text-[var(--ft-ink)]"
                      )}
                    >
                      {ws.name}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="ft-btn inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-3 text-xs font-medium text-[var(--ft-ink-soft)] hover:border-[var(--ft-transfer)] hover:text-[var(--ft-ink)] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.workspace.createWorkspace}</span>
            </button>

            <ThemeToggleButton locale={locale} />

            <Link
              href={switchedLocalePath}
              className="ft-btn inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] px-2.5 text-xs font-semibold text-[var(--ft-ink-soft)] hover:border-[var(--ft-transfer)] hover:text-[var(--ft-ink)]"
              aria-label={
                locale === "id" ? "Switch language to English" : "Ubah bahasa ke Indonesia"
              }
            >
              {otherLocale.toUpperCase()}
            </Link>
          </div>
        </div>

        <main className="flex-1 min-w-0">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
            {children}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label="Primary mobile navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--ft-border)] bg-[var(--ft-sidebar)] px-2 py-1.5"
      >
        <div className="grid grid-cols-4 gap-1">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            const active = isActiveLink(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "min-h-11 flex flex-col items-center justify-center gap-0.5 rounded-lg px-1 py-1 text-[11px] font-medium transition-colors",
                  active
                    ? "text-[var(--ft-income)] bg-[var(--ft-nav-active-bg)]"
                    : "text-[var(--ft-ink-muted)]"
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Create Workspace Modal */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title={t.workspace.createWorkspace}
      >
        <form onSubmit={handleCreateWorkspace} className="space-y-4">
          <div>
            <FieldLabel htmlFor="new-ws-name" required>
              {t.onboarding.workspaceName}
            </FieldLabel>
            <Input
              id="new-ws-name"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              placeholder={
                locale === "en"
                  ? "e.g. Coffee Shop, Personal"
                  : "Contoh: Usaha Kopi, Pribadi"
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel htmlFor="new-ws-type">{t.onboarding.workspaceType}</FieldLabel>
              <Select
                id="new-ws-type"
                value={wsType}
                onChange={(e) => setWsType(e.target.value as WorkspaceType)}
              >
                <option value="personal">{t.workspace.types.personal}</option>
                <option value="business">{t.workspace.types.business}</option>
                <option value="project">{t.workspace.types.project}</option>
                <option value="other">{t.workspace.types.other}</option>
              </Select>
            </div>
            <div>
              <FieldLabel htmlFor="new-ws-currency">{t.onboarding.currency}</FieldLabel>
              <Select
                id="new-ws-currency"
                value={wsCurrency}
                onChange={(e) => setWsCurrency(e.target.value as CurrencyCode)}
              >
                <option value="IDR">IDR (Rupiah)</option>
                <option value="USD">USD ($)</option>
                <option value="SGD">SGD (S$)</option>
                <option value="EUR">EUR (€)</option>
              </Select>
            </div>
          </div>

          <div>
            <FieldLabel htmlFor="new-ws-tz">{t.onboarding.timezone}</FieldLabel>
            <Select
              id="new-ws-tz"
              value={wsTimezone}
              onChange={(e) => setWsTimezone(e.target.value)}
            >
              {TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>

          <FieldError message={wsError} />

          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setCreateModalOpen(false)}
              disabled={isPending}
            >
              {t.common.cancel}
            </Button>
            <Button type="submit" loading={isPending}>
              {t.common.create}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
