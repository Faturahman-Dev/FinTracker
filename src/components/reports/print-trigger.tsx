"use client";

import React from "react";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/primitives";

export function PrintButton({ label }: { label: string }) {
  return (
    <Button onClick={() => window.print()}>
      <Printer className="h-4 w-4" aria-hidden="true" />
      <span>{label}</span>
    </Button>
  );
}
