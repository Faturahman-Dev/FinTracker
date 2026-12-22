export interface SupabaseEnvStatus {
  configured: boolean;
  url: string;
  anonKey: string;
  error?: string;
}

function normalizeSupabaseUrl(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  return trimmed.replace(/\/rest\/v1$/i, "");
}

export function getSupabaseEnvStatus(): SupabaseEnvStatus {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const rawKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const url = normalizeSupabaseUrl(rawUrl);
  const anonKey = rawKey.trim();

  if (!url || !anonKey || anonKey.includes("PASTE_YOUR_")) {
    return {
      configured: false,
      url,
      anonKey: "",
      error:
        "NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi di .env.local.",
    };
  }

  // Hard security guardrail: never allow Supabase secret / service-role keys in browser env
  if (anonKey.startsWith("sb_secret_")) {
    return {
      configured: false,
      url,
      anonKey: "",
      error:
        "Konfigurasi tidak aman: NEXT_PUBLIC_SUPABASE_ANON_KEY menggunakan sb_secret_ (Secret Key). Ganti dengan Publishable Key (sb_publishable_...) atau anon public key.",
    };
  }

  return {
    configured: true,
    url,
    anonKey,
  };
}

export function requireSupabaseEnv(): { url: string; anonKey: string } {
  const status = getSupabaseEnvStatus();
  if (!status.configured) {
    throw new Error(status.error ?? "Supabase environment is not configured.");
  }
  return { url: status.url, anonKey: status.anonKey };
}
