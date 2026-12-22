"use client";

import React from "react";
import { Button, ErrorBanner } from "@/components/ui/primitives";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="py-8">
      <ErrorBanner
        title="Terjadi kesalahan saat memuat halaman"
        message={error.message || "Silakan coba muat ulang data ini."}
        action={
          <Button variant="outline" size="sm" onClick={reset}>
            Coba Lagi
          </Button>
        }
      />
    </div>
  );
}
