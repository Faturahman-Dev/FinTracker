"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { registerAction } from "@/actions/auth";
import {
  Button,
  ErrorBanner,
  FieldLabel,
  Input,
} from "@/components/ui/primitives";
import { getDictionary } from "@/lib/i18n/dictionaries";
import type { Locale } from "@/types/database";

export function RegisterForm({ locale }: { locale: Locale }) {
  const t = getDictionary(locale);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await registerAction(locale, {
        fullName,
        email,
        password,
        confirmPassword,
      });
      if (!res) return;
      if (!res.ok) {
        setError(res.error ?? "Gagal mendaftar.");
        return;
      }
      if (res.data?.needsEmailConfirmation) {
        setNeedsConfirmation(true);
      }
    });
  }

  if (needsConfirmation) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg border border-[#B6DEC9] bg-[#E8F4EE] p-4 text-sm text-[#0D4A31]">
          {t.auth.checkEmailNotice}
        </div>
        <Link
          href={`/${locale}/login`}
          className="inline-flex w-full min-h-11 items-center justify-center rounded-lg border border-[#9E9B90] bg-white px-4 text-sm font-medium text-[#17191C] hover:bg-[#F6F5F0]"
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
        <FieldLabel htmlFor="reg-name" required>
          {t.auth.fullName}
        </FieldLabel>
        <Input
          id="reg-name"
          type="text"
          autoComplete="name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={locale === "en" ? "Your Full Name" : "Nama Lengkap Anda"}
          required
        />
      </div>

      <div>
        <FieldLabel htmlFor="reg-email" required>
          {t.auth.email}
        </FieldLabel>
        <Input
          id="reg-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="email@example.com"
          required
        />
      </div>

      <div>
        <FieldLabel htmlFor="reg-password" required>
          {t.auth.password}
        </FieldLabel>
        <Input
          id="reg-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        />
      </div>

      <div>
        <FieldLabel htmlFor="reg-confirm" required>
          {t.auth.confirmPassword}
        </FieldLabel>
        <Input
          id="reg-confirm"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
      </div>

      <Button type="submit" className="w-full" loading={isPending}>
        {t.auth.signUp}
      </Button>

      <p className="pt-2 text-center text-sm text-[#4E535C]">
        {t.auth.hasAccount}{" "}
        <Link
          href={`/${locale}/login`}
          className="font-semibold text-[#115E3F] hover:underline"
        >
          {t.auth.signIn}
        </Link>
      </p>
    </form>
  );
}
