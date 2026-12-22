"use client";

import React, { useState, useTransition } from "react";
import { resetPasswordAction } from "@/actions/auth";
import { Button, ErrorBanner, FieldLabel, Input } from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/types/database";

export function ResetPasswordForm({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await resetPasswordAction(locale, { password, confirmPassword });
      if (res && !res.ok) {
        setError(res.error ?? "Gagal memperbarui kata sandi.");
      }
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && <ErrorBanner message={error} />}
      <div>
        <FieldLabel htmlFor="reset-pw" required>
          {t.auth.password}
        </FieldLabel>
        <Input
          id="reset-pw"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>
      <div>
        <FieldLabel htmlFor="reset-pw2" required>
          {t.auth.confirmPassword}
        </FieldLabel>
        <Input
          id="reset-pw2"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
      </div>
      <Button type="submit" className="w-full" loading={isPending}>
        {t.auth.updatePassword}
      </Button>
    </form>
  );
}
