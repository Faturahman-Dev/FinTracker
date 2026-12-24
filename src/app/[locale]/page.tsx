import React from "react";
import { redirect } from "next/navigation";
import { LandingHero } from "@/components/landing/landing-hero";
import { normalizeLocale } from "@/lib/i18n/config";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export default async function LocaleHomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = normalizeLocale(rawLocale);

  const env = getSupabaseEnvStatus();
  if (env.configured) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        redirect(`/${locale}/dashboard`);
      }
    } catch {
      // Show landing page if session check cannot reach auth
    }
  }

  return <LandingHero locale={locale} />;
}
