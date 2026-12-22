import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isValidLocale } from "@/lib/i18n/config";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (locale === "en") {
    return {
      title: "FinTracker | Multi-Workspace Finance Tracker",
      description:
        "Record income, expenses, inter-account transfers, budgets, and cashflow reports across separate workspaces.",
    };
  }
  return {
    title: "FinTracker | Pencatatan Keuangan Multi-Workspace",
    description:
      "Aplikasi pencatatan keuangan untuk pemasukan, pengeluaran, transfer antar-akun, anggaran, dan laporan arus kas.",
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) {
    notFound();
  }

  return <div data-locale={locale}>{children}</div>;
}
