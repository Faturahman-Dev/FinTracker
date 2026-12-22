import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "FinTracker",
    short_name: "FinTracker",
    description:
      "Aplikasi pencatatan keuangan multi-workspace untuk pemasukan, pengeluaran, transfer antar-akun, anggaran, dan laporan arus kas.",
    start_url: "/id/dashboard",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#F6F5F0",
    theme_color: "#115E3F",
    lang: "id",
    categories: ["finance", "productivity", "business"],
    icons: [
      {
        src: "/icons/icon-192x192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512x512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
