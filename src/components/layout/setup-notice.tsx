import React from "react";
import { ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/primitives";
import type { Locale } from "@/types/database";

export function SetupNotice({
  locale,
  message,
}: {
  locale: Locale;
  message: string;
}) {
  const isEn = locale === "en";
  const isSecretKeyError = message.includes("sb_secret_");
  const displayMessage = isEn
    ? isSecretKeyError
      ? "Unsafe configuration: NEXT_PUBLIC_SUPABASE_ANON_KEY uses an sb_secret_ key. Replace it with your Publishable Key (sb_publishable_...) or legacy anon public key."
      : "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are not configured in .env.local yet."
    : message;

  return (
    <div className="min-h-dvh flex items-center justify-center p-4 ft-midnight-backdrop">
      <Card className="max-w-xl w-full p-5 sm:p-8 space-y-5 overflow-hidden">
        <div className="flex items-start gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--ft-expense-bg)] text-[var(--ft-expense)]">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-lg font-semibold text-[var(--ft-ink)]">
              {isEn ? "Supabase Configuration Required" : "Konfigurasi Supabase Diperlukan"}
            </h1>
            <p className="mt-1 text-sm text-[var(--ft-ink-muted)] break-words [overflow-wrap:anywhere]">
              {displayMessage}
            </p>
          </div>
        </div>

        <div className="rounded-lg border border-[var(--ft-border)] bg-[var(--ft-surface-alt)] p-4 space-y-2 text-sm text-[var(--ft-ink)] min-w-0">
          <p className="font-medium">
            {isEn ? "Steps to connect your Supabase project:" : "Langkah menghubungkan proyek Supabase Anda:"}
          </p>
          <ol className="list-decimal list-inside space-y-2 text-[var(--ft-ink-muted)] break-words [overflow-wrap:anywhere]">
            <li>
              {isEn
                ? "Open Supabase Dashboard -> Project Settings -> API Keys."
                : "Buka Supabase Dashboard -> Project Settings -> API Keys."}
            </li>
            <li>
              {isEn
                ? "Copy the Publishable Key (sb_publishable_...) or legacy anon public key. Never use sb_secret_ or service_role keys."
                : "Salin Publishable Key (sb_publishable_...) atau legacy anon public key. Jangan pernah memakai sb_secret_ atau service_role key."}
            </li>
            <li>
              {isEn ? (
                <>
                  Update <code className="font-mono text-xs break-all text-[var(--ft-transfer)]">NEXT_PUBLIC_SUPABASE_URL</code> (base URL without <code className="font-mono text-xs text-[var(--ft-transfer)]">/rest/v1/</code>) and <code className="font-mono text-xs break-all text-[var(--ft-transfer)]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> in <code className="font-mono text-xs text-[var(--ft-transfer)]">.env.local</code>.
                </>
              ) : (
                <>
                  Isi <code className="font-mono text-xs break-all text-[var(--ft-transfer)]">NEXT_PUBLIC_SUPABASE_URL</code> (URL dasar tanpa <code className="font-mono text-xs text-[var(--ft-transfer)]">/rest/v1/</code>) dan <code className="font-mono text-xs break-all text-[var(--ft-transfer)]">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> di file <code className="font-mono text-xs text-[var(--ft-transfer)]">.env.local</code>.
                </>
              )}
            </li>
            <li>
              {isEn ? (
                <>
                  Run <code className="font-mono text-xs break-all text-[var(--ft-transfer)]">supabase/migrations/202612220001_initial_schema.sql</code> in Supabase SQL Editor, then restart the dev server.
                </>
              ) : (
                <>
                  Jalankan file <code className="font-mono text-xs break-all text-[var(--ft-transfer)]">supabase/migrations/202612220001_initial_schema.sql</code> di Supabase SQL Editor, lalu jalankan ulang dev server.
                </>
              )}
            </li>
          </ol>
        </div>
      </Card>
    </div>
  );
}
