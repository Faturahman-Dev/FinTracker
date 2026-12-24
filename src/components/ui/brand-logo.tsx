import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "group inline-flex items-center gap-2.5 select-none transition-transform duration-200 hover:scale-[1.02]",
        className
      )}
    >
      <Image
        src="/brand/logo-fintracker.png"
        alt="FinTracker"
        width={compact ? 26 : 30}
        height={compact ? 29 : 34}
        priority
        className={cn(
          "shrink-0 object-contain transition-transform duration-300 group-hover:scale-105",
          compact ? "h-7 w-auto" : "h-8 w-auto"
        )}
      />
      {!compact && (
        <>
          <Image
            src="/brand/text-fintracker.png"
            alt="FinTracker"
            width={142}
            height={15}
            priority
            className="ft-wordmark-dark h-[15px] w-auto object-contain"
          />
          <Image
            src="/brand/text-fintracker-dark.png"
            alt="FinTracker"
            width={142}
            height={15}
            priority
            className="ft-wordmark-light h-[15px] w-auto object-contain"
          />
        </>
      )}
    </span>
  );
}
