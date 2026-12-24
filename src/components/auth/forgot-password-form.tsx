"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { forgotPasswordAction } from "@/actions/auth";
import { Button, ErrorBanner, FieldLabel, Input } from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/types/database";

export function ForgotPasswordForm({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await forgotPasswordAction(locale, { email });
      if (!res.ok) {
        setError(res.error ?? "Gagal mengirim tautan pemulihan.");
        return;
      }
      setSent(true);
    });
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-[var(--ft-income-border)] bg-[var(--ft-income-bg)] p-4 text-sm text-[var(--ft-income)]">
          {t.auth.checkEmailNotice}
        </div>
        <Link
          href={`/${locale}/login`}
          className="ft-btn inline-flex w-full min-h-11 items-center justify-center rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-4 text-sm font-medium text-[var(--ft-ink)] hover:bg-[var(--ft-surface-elevated)]"
        >
          {t.auth.backToLogin}
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <div>
        <FieldLabel htmlFor="forgot-email" required>
          {t.auth.email}
        </FieldLabel>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@example.com"
          required
        />
      </div>

      <Button type="submit" className="w-full" loading={isPending}>
        {t.auth.sendResetLink}
      </Button>

      <p className="pt-2 text-center text-sm text-[var(--ft-ink-muted)]">
        <Link
          href={`/${locale}/login`}
          className="font-semibold text-[var(--ft-transfer)] hover:underline"
        >
          {t.auth.backToLogin}
        </Link>
      </p>
    </form>
  );
}
