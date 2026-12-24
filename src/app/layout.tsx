import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import { IBM_Plex_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { PwaRegister } from "@/components/layout/pwa-register";
import {
  ThemeProvider,
  type ThemePreference,
} from "@/components/theme/theme-provider";
import { ScrollProgressBar } from "@/components/ui/motion-primitives";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FinTracker | Pencatatan Keuangan Multi-Workspace",
  description:
    "Aplikasi pencatatan keuangan untuk pemasukan, pengeluaran, transfer antar-akun, anggaran, dan laporan arus kas.",
  applicationName: "FinTracker",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FinTracker",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#07111F" },
    { media: "(prefers-color-scheme: light)", color: "#F3F7FC" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();
  const rawTheme = cookieStore.get("fintracker_theme")?.value;
  const initialPreference: ThemePreference =
    rawTheme === "light" || rawTheme === "dark" || rawTheme === "system"
      ? rawTheme
      : "dark";
  const initialResolved = initialPreference === "light" ? "light" : "dark";

  return (
    <html
      lang="id"
      data-theme={initialResolved}
      className={`${plusJakartaSans.variable} ${ibmPlexMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-dvh bg-[var(--ft-canvas)] text-[var(--ft-ink)] antialiased">
        <ThemeProvider initialPreference={initialPreference}>
          <PwaRegister />
          <ScrollProgressBar />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
