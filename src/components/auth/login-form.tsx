"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { loginAction } from "@/actions/auth";
import {
  Button,
  ErrorBanner,
  FieldLabel,
  Input,
} from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/types/database";

export function LoginForm({
  locale,
  nextPath,
  resetSuccess,
}: {
  locale: Locale;
  nextPath?: string;
  resetSuccess?: boolean;
}) {
  const t = getDictionary(locale);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await loginAction(locale, { email, password, next: nextPath });
      if (res && !res.ok) {
        setError(res.error ?? "Gagal masuk.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {resetSuccess && (
        <div className="rounded-lg border border-[var(--ft-income-border)] bg-[var(--ft-income-bg)] p-3 text-sm text-[var(--ft-income)]">
          {t.auth.passwordUpdated}
        </div>
      )}

      {error && <ErrorBanner message={error} />}

      <div>
        <FieldLabel htmlFor="login-email" required>
          {t.auth.email}
        </FieldLabel>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@example.com"
          required
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="login-password" className="text-sm font-medium text-[var(--ft-ink-soft)]">
            {t.auth.password}
            <span className="text-[var(--ft-expense)] ml-0.5">*</span>
          </label>
          <Link
            href={`/${locale}/forgot-password`}
            className="text-xs font-medium text-[var(--ft-transfer)] hover:underline"
          >
            {t.auth.forgotPasswordLink}
          </Link>
        </div>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      <Button type="submit" className="w-full" loading={isPending}>
        {t.auth.signIn}
      </Button>

      <p className="pt-2 text-center text-sm text-[var(--ft-ink-muted)]">
        {t.auth.noAccount}{" "}
        <Link
          href={`/${locale}/register`}
          className="font-semibold text-[var(--ft-income)] hover:underline"
        >
          {t.auth.signUp}
        </Link>
      </p>
    </form>
  );
}
