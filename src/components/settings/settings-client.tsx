"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Copy,
  Download,
  Palette,
  ShieldAlert,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import {
  deleteWorkspaceAction,
  inviteMemberAction,
  removeMemberAction,
  revokeInvitationAction,
  updateMemberRoleAction,
  updateProfileAction,
  updateWorkspaceAction,
} from "@/actions/workspace";
import { ThemeSelectorCards } from "@/components/theme/theme-provider";
import { Reveal } from "@/components/ui/motion-primitives";
import {
  Badge,
  Button,
  Card,
  ErrorBanner,
  FieldLabel,
  Input,
  Modal,
  Select,
} from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type {
  CurrencyCode,
  DateFormatOption,
  Locale,
  MemberRole,
  Profile,
  WorkspaceInvitation,
  WorkspaceMemberProfile,
  WorkspaceType,
  WorkspaceWithRole,
} from "@/types/database";

export function SettingsClient({
  locale,
  userId,
  userEmail,
  profile,
  workspace,
  members,
  invitations,
}: {
  locale: Locale;
  userId: string;
  userEmail: string;
  profile: Profile | null;
  workspace: WorkspaceWithRole;
  members: WorkspaceMemberProfile[];
  invitations: WorkspaceInvitation[];
}) {
  const t = getDictionary(locale);
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const isOwner = workspace.role === "owner";

  const [fullName, setFullName] = useState(profile?.full_name ?? "");
  const [preferredLocale, setPreferredLocale] = useState<Locale>(
    profile?.preferred_locale ?? locale
  );
  const [dateFormat, setDateFormat] = useState<DateFormatOption>(
    profile?.date_format ?? "dd MMM yyyy"
  );

  const [wsName, setWsName] = useState(workspace.name);
  const [wsType, setWsType] = useState<WorkspaceType>(workspace.type);
  const [wsCurrency, setWsCurrency] = useState<CurrencyCode>(workspace.currency);
  const [wsTimezone, setWsTimezone] = useState(workspace.timezone);

  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<MemberRole>("member");
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [confirmWsName, setConfirmWsName] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateProfileAction(locale, {
        fullName,
        preferredLocale,
        dateFormat,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Gagal memperbarui profil.");
        return;
      }
      toast.success(
        locale === "en" ? "Profile preferences saved." : "Profil dan preferensi disimpan."
      );
      if (preferredLocale !== locale) {
        router.push(`/${preferredLocale}/settings`);
      } else {
        router.refresh();
      }
    });
  }

  function handleSaveWorkspace(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await updateWorkspaceAction(locale, workspace.id, {
        name: wsName,
        type: wsType,
        currency: wsCurrency,
        timezone: wsTimezone,
      });
      if (!res.ok) {
        toast.error(res.error ?? "Gagal memperbarui workspace.");
        return;
      }
      toast.success(
        locale === "en" ? "Workspace updated." : "Pengaturan workspace diperbarui."
      );
      router.refresh();
    });
  }

  function handleInvite(e: React.FormEvent) {
    e.preventDefault();
    setLastInviteUrl(null);
    startTransition(async () => {
      const res = await inviteMemberAction(locale, workspace.id, {
        email: inviteEmail,
        role: inviteRole,
      });
      if (!res.ok || !res.data) {
        toast.error(res.error ?? "Gagal membuat undangan.");
        return;
      }
      const fullUrl = `${window.location.origin}${res.data.invitePath}`;
      setLastInviteUrl(fullUrl);
      setInviteEmail("");
      toast.success(
        locale === "en"
          ? "Invitation link created. Share it with your team member."
          : "Tautan undangan dibuat. Bagikan tautan tersebut ke anggota tim Anda."
      );
      router.refresh();
    });
  }

  function handleCopyUrl(url: string) {
    navigator.clipboard.writeText(url);
    toast.success(t.common.copied);
  }

  function handleRevoke(invId: string) {
    startTransition(async () => {
      const res = await revokeInvitationAction(locale, workspace.id, invId);
      if (!res.ok) {
        toast.error(res.error ?? "Gagal mencabut undangan.");
        return;
      }
      toast.success(locale === "en" ? "Invitation revoked." : "Undangan dicabut.");
      router.refresh();
    });
  }

  function handleChangeRole(memberId: string, newRole: MemberRole) {
    startTransition(async () => {
      const res = await updateMemberRoleAction(locale, workspace.id, memberId, newRole);
      if (!res.ok) {
        toast.error(res.error ?? "Gagal mengubah peran anggota.");
        return;
      }
      toast.success(locale === "en" ? "Role updated." : "Peran anggota diperbarui.");
      router.refresh();
    });
  }

  function handleRemoveMember(memberId: string) {
    startTransition(async () => {
      const res = await removeMemberAction(locale, workspace.id, memberId);
      if (!res.ok) {
        toast.error(res.error ?? "Gagal mengeluarkan anggota.");
        return;
      }
      toast.success(locale === "en" ? "Member removed." : "Anggota dikeluarkan.");
      router.refresh();
    });
  }

  function handleDeleteWorkspace(e: React.FormEvent) {
    e.preventDefault();
    setDeleteError(null);
    if (confirmWsName.trim() !== workspace.name.trim()) {
      setDeleteError(
        locale === "en"
          ? "Workspace name does not match."
          : "Nama workspace yang diketik tidak cocok."
      );
      return;
    }
    startTransition(async () => {
      const res = await deleteWorkspaceAction(locale, workspace.id, confirmWsName);
      if (res && !res.ok) {
        setDeleteError(res.error ?? "Gagal menghapus workspace.");
      }
    });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[var(--ft-ink)]">
          {t.settings.title}
        </h1>
        <p className="mt-1 text-sm text-[var(--ft-ink-muted)]">{t.settings.subtitle}</p>
      </div>

      {/* Appearance / Dark & Light Mode Selector */}
      <Reveal>
        <Card className="space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-[var(--ft-income)]" aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold text-[var(--ft-ink)]">
                {locale === "en" ? "Appearance & Theme" : "Tema Tampilan"}
              </h2>
              <p className="text-xs text-[var(--ft-ink-muted)]">
                {locale === "en"
                  ? "Switch between Dark Mode, Light Mode, or follow your device preference."
                  : "Pilih Mode Gelap, Mode Terang, atau ikuti pengaturan perangkat Anda."}
              </p>
            </div>
          </div>
          <ThemeSelectorCards locale={locale} />
        </Card>
      </Reveal>

      {/* Profile & Preferences */}
      <Reveal delay={60}>
        <Card>
          <h2 className="text-base font-semibold text-[var(--ft-ink)] mb-4">
            {t.settings.profileSection} & {t.settings.preferencesSection}
          </h2>
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="prof-name" required>
                  {t.auth.fullName}
                </FieldLabel>
                <Input
                  id="prof-name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="prof-email">{t.auth.email}</FieldLabel>
                <Input id="prof-email" value={userEmail} disabled />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="prof-locale">{t.settings.language}</FieldLabel>
                <Select
                  id="prof-locale"
                  value={preferredLocale}
                  onChange={(e) => setPreferredLocale(e.target.value as Locale)}
                >
                  <option value="id">Bahasa Indonesia (ID)</option>
                  <option value="en">English (EN)</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="prof-datefmt">{t.settings.dateFormat}</FieldLabel>
                <Select
                  id="prof-datefmt"
                  value={dateFormat}
                  onChange={(e) => setDateFormat(e.target.value as DateFormatOption)}
                >
                  <option value="dd MMM yyyy">22 Des 2026 (dd MMM yyyy)</option>
                  <option value="dd/MM/yyyy">22/12/2026 (dd/MM/yyyy)</option>
                  <option value="yyyy-MM-dd">2026-12-22 (yyyy-MM-dd)</option>
                </Select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button type="submit" loading={isPending}>
                {t.common.save}
              </Button>
            </div>
          </form>
        </Card>
      </Reveal>

      {/* Workspace Settings */}
      <Reveal delay={100}>
        <Card>
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-base font-semibold text-[var(--ft-ink)]">
              {t.settings.workspaceSection}
            </h2>
            <Badge tone={isOwner ? "income" : "neutral"}>
              {t.workspace.roles[workspace.role]}
            </Badge>
          </div>

          {!isOwner && (
            <p className="mb-4 rounded-lg border border-[var(--ft-border)] bg-[var(--ft-surface-alt)] p-3 text-xs text-[var(--ft-ink-muted)]">
              {t.settings.ownerOnlyHint}
            </p>
          )}

          <form onSubmit={handleSaveWorkspace} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="ws-name" required>
                  {t.onboarding.workspaceName}
                </FieldLabel>
                <Input
                  id="ws-name"
                  value={wsName}
                  onChange={(e) => setWsName(e.target.value)}
                  disabled={!isOwner}
                  required
                />
              </div>
              <div>
                <FieldLabel htmlFor="ws-type">{t.onboarding.workspaceType}</FieldLabel>
                <Select
                  id="ws-type"
                  value={wsType}
                  onChange={(e) => setWsType(e.target.value as WorkspaceType)}
                  disabled={!isOwner}
                >
                  <option value="personal">{t.workspace.types.personal}</option>
                  <option value="business">{t.workspace.types.business}</option>
                  <option value="project">{t.workspace.types.project}</option>
                  <option value="other">{t.workspace.types.other}</option>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="ws-currency">{t.onboarding.currency}</FieldLabel>
                <Select
                  id="ws-currency"
                  value={wsCurrency}
                  onChange={(e) => setWsCurrency(e.target.value as CurrencyCode)}
                  disabled={!isOwner}
                >
                  <option value="IDR">IDR (Rupiah)</option>
                  <option value="USD">USD ($)</option>
                  <option value="SGD">SGD (S$)</option>
                  <option value="EUR">EUR (€)</option>
                </Select>
              </div>
              <div>
                <FieldLabel htmlFor="ws-tz">{t.onboarding.timezone}</FieldLabel>
                <Select
                  id="ws-tz"
                  value={wsTimezone}
                  onChange={(e) => setWsTimezone(e.target.value)}
                  disabled={!isOwner}
                >
                  <option value="Asia/Jakarta">Asia/Jakarta (WIB)</option>
                  <option value="Asia/Makassar">Asia/Makassar (WITA)</option>
                  <option value="Asia/Jayapura">Asia/Jayapura (WIT)</option>
                  <option value="Asia/Singapore">Asia/Singapore</option>
                  <option value="UTC">UTC</option>
                </Select>
              </div>
            </div>

            {isOwner && (
              <div className="flex justify-end">
                <Button type="submit" loading={isPending}>
                  {t.common.save}
                </Button>
              </div>
            )}
          </form>
        </Card>
      </Reveal>

      {/* Members & Invitations */}
      <Reveal delay={140}>
        <Card className="space-y-5">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-[var(--ft-transfer)]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--ft-ink)]">
              {t.settings.membersSection}
            </h2>
          </div>

          {isOwner && (
            <form
              onSubmit={handleInvite}
              className="space-y-3 rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface-alt)] p-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                <div className="sm:col-span-6">
                  <FieldLabel htmlFor="inv-email" required>
                    {t.settings.inviteEmail}
                  </FieldLabel>
                  <Input
                    id="inv-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@example.com"
                    required
                  />
                </div>
                <div className="sm:col-span-3">
                  <FieldLabel htmlFor="inv-role">{t.settings.inviteRole}</FieldLabel>
                  <Select
                    id="inv-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as MemberRole)}
                  >
                    <option value="member">{t.workspace.roles.member}</option>
                    <option value="owner">{t.workspace.roles.owner}</option>
                  </Select>
                </div>
                <div className="sm:col-span-3">
                  <Button type="submit" className="w-full" loading={isPending}>
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>{t.settings.sendInvite}</span>
                  </Button>
                </div>
              </div>

              {lastInviteUrl && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--ft-income-border)] bg-[var(--ft-income-bg)] p-3 text-xs text-[var(--ft-income)]">
                  <span className="font-mono break-all">{lastInviteUrl}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleCopyUrl(lastInviteUrl)}
                    className="shrink-0"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.common.copyLink}</span>
                  </Button>
                </div>
              )}
            </form>
          )}

          <ul className="divide-y divide-[var(--ft-border-subtle)]">
            {members.map((m) => (
              <li
                key={m.member_id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--ft-ink)] truncate">
                    {m.full_name}{" "}
                    {m.user_id === userId && (
                      <span className="text-xs text-[var(--ft-ink-muted)]">
                        ({locale === "en" ? "You" : "Anda"})
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--ft-ink-muted)] truncate">{m.email}</p>
                </div>

                <div className="flex items-center gap-2">
                  {isOwner && m.user_id !== userId ? (
                    <>
                      <Select
                        aria-label={`Role for ${m.email}`}
                        value={m.role}
                        onChange={(e) =>
                          handleChangeRole(m.member_id, e.target.value as MemberRole)
                        }
                        className="w-32 min-h-9 py-1 text-xs"
                      >
                        <option value="member">{t.workspace.roles.member}</option>
                        <option value="owner">{t.workspace.roles.owner}</option>
                      </Select>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveMember(m.member_id)}
                        className="text-[var(--ft-expense)] hover:bg-[var(--ft-expense-bg)]"
                        disabled={isPending}
                      >
                        {t.settings.removeMember}
                      </Button>
                    </>
                  ) : (
                    <Badge tone={m.role === "owner" ? "income" : "neutral"}>
                      {t.workspace.roles[m.role]}
                    </Badge>
                  )}

                  {!isOwner && m.user_id === userId && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveMember(m.member_id)}
                      disabled={isPending}
                    >
                      {t.settings.leaveWorkspaceBtn}
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>

          {isOwner && invitations.length > 0 && (
            <div className="pt-3 border-t border-[var(--ft-border)] space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--ft-ink-muted)]">
                {t.settings.pendingInvitations}
              </h3>
              <ul className="space-y-2">
                {invitations.map((inv) => {
                  const invitePath = `/${locale}/invite/${inv.token}`;
                  return (
                    <li
                      key={inv.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-[var(--ft-border)] bg-[var(--ft-surface-alt)] px-3 py-2.5 text-sm"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[var(--ft-ink)] truncate">{inv.email}</p>
                        <p className="text-xs text-[var(--ft-ink-muted)]">
                          {t.workspace.roles[inv.role]}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            handleCopyUrl(`${window.location.origin}${invitePath}`)
                          }
                        >
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t.common.copyLink}</span>
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleRevoke(inv.id)}
                          className="text-[var(--ft-expense)] hover:bg-[var(--ft-expense-bg)]"
                          disabled={isPending}
                        >
                          {t.settings.revokeInvite}
                        </Button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </Card>
      </Reveal>

      {/* Export / Backup */}
      <Reveal delay={180}>
        <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-[var(--ft-ink)]">
              {t.settings.backupSection}
            </h2>
            <p className="mt-1 text-sm text-[var(--ft-ink-muted)]">{t.settings.backupDesc}</p>
          </div>
          <a
            href={`/api/export/csv?workspaceId=${encodeURIComponent(workspace.id)}`}
            className="ft-btn inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-4 text-sm font-medium text-[var(--ft-ink)] hover:bg-[var(--ft-surface-elevated)] shrink-0"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t.settings.downloadCsvBackup}</span>
          </a>
        </Card>
      </Reveal>

      {/* Danger Zone */}
      {isOwner && (
        <Reveal delay={220}>
          <Card
            className="border-[var(--ft-expense-border)] space-y-4"
            interactive={false}
          >
            <div
              className="rounded-lg p-4 space-y-4 border border-[var(--ft-expense-border)]"
              style={{ backgroundColor: "var(--ft-danger-card-bg)" }}
            >
              <div className="flex items-start gap-3">
                <ShieldAlert
                  className="h-5 w-5 text-[var(--ft-expense)] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div>
                  <h2
                    className="text-base font-semibold"
                    style={{ color: "var(--ft-danger-card-title)" }}
                  >
                    {t.settings.dangerSection}
                  </h2>
                  <p
                    className="mt-1 text-sm"
                    style={{ color: "var(--ft-danger-card-text)" }}
                  >
                    {t.settings.deleteWorkspaceDesc}
                  </p>
                </div>
              </div>
              <div>
                <Button
                  variant="danger"
                  onClick={() => {
                    setConfirmWsName("");
                    setDeleteError(null);
                    setDeleteModalOpen(true);
                  }}
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>{t.settings.deleteWorkspaceBtn}</span>
                </Button>
              </div>
            </div>
          </Card>
        </Reveal>
      )}

      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title={t.settings.deleteWorkspaceTitle}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleDeleteWorkspace} className="space-y-4">
          <p className="text-sm text-[var(--ft-ink-muted)] leading-relaxed">
            {t.settings.deleteWorkspaceDesc}
          </p>
          {deleteError && <ErrorBanner message={deleteError} />}
          <div>
            <FieldLabel htmlFor="confirm-del-ws" required>
              {t.settings.deleteWorkspaceConfirmLabel}{" "}
              <strong className="text-[var(--ft-ink)]">{workspace.name}</strong>
            </FieldLabel>
            <Input
              id="confirm-del-ws"
              value={confirmWsName}
              onChange={(e) => setConfirmWsName(e.target.value)}
              placeholder={workspace.name}
              required
            />
          </div>
          <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
            <Button
              variant="outline"
              onClick={() => setDeleteModalOpen(false)}
              disabled={isPending}
            >
              {t.common.cancel}
            </Button>
            <Button
              type="submit"
              variant="danger"
              disabled={confirmWsName.trim() !== workspace.name.trim()}
              loading={isPending}
            >
              {t.settings.deleteWorkspaceBtn}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
