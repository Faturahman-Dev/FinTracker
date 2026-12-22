"use client";

import React, { useEffect, useId } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "bg-[#115E3F] text-white hover:bg-[#0C4930] border border-transparent disabled:opacity-55",
  secondary:
    "bg-[#F1EFE8] text-[#17191C] hover:bg-[#E6E3D8] border border-[#DFDDD4] disabled:opacity-55",
  outline:
    "bg-white text-[#17191C] hover:bg-[#F6F5F0] border border-[#9E9B90] disabled:opacity-55",
  ghost:
    "bg-transparent text-[#17191C] hover:bg-[#F1EFE8] border border-transparent disabled:opacity-55",
  danger:
    "bg-[#B42318] text-white hover:bg-[#912018] border border-transparent disabled:opacity-55",
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: "min-h-9 px-3 text-sm",
  md: "min-h-11 px-4 text-sm",
  lg: "min-h-12 px-5 text-base",
};

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors cursor-pointer disabled:cursor-not-allowed",
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full min-h-11 rounded-lg border border-[#9E9B90] bg-white px-3 py-2 text-sm text-[#17191C] placeholder:text-[#6B707A] transition-colors focus:border-[#115E3F] disabled:bg-[#F1EFE8] disabled:text-[#4E535C]",
        className
      )}
      {...props}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-lg border border-[#9E9B90] bg-white px-3 py-2 text-sm text-[#17191C] placeholder:text-[#6B707A] transition-colors focus:border-[#115E3F] disabled:bg-[#F1EFE8] disabled:text-[#4E535C]",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full min-h-11 rounded-lg border border-[#9E9B90] bg-white px-3 py-2 text-sm text-[#17191C] transition-colors focus:border-[#115E3F] disabled:bg-[#F1EFE8] disabled:text-[#4E535C]",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function FieldLabel({
  htmlFor,
  children,
  required,
  className,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn("block text-sm font-medium text-[#17191C] mb-1.5", className)}
    >
      {children}
      {required && (
        <span className="text-[#B42318] ml-0.5" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-[#B42318]">
      {message}
    </p>
  );
}

export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[#DFDDD4] bg-white p-5 print-clean-card",
        className
      )}
    >
      {children}
    </div>
  );
}

type BadgeTone = "neutral" | "income" | "expense" | "transfer" | "warning";

const BADGE_STYLES: Record<BadgeTone, string> = {
  neutral: "bg-[#F1EFE8] text-[#353940] border-[#DFDDD4]",
  income: "bg-[#E8F4EE] text-[#0D4A31] border-[#B6DEC9]",
  expense: "bg-[#FDECEB] text-[#912018] border-[#F5C2BE]",
  transfer: "bg-[#EBF2FE] text-[#1E40AF] border-[#BFD6FC]",
  warning: "bg-[#FFF3E6] text-[#9A3412] border-[#F9D0A8]",
};

export function Badge({
  tone = "neutral",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium",
        BADGE_STYLES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  maxWidth = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  const titleId = useId();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "w-full rounded-xl border border-[#DFDDD4] bg-white p-6 shadow-xl my-auto max-h-[90dvh] overflow-y-auto",
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DFDDD4]">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-[#17191C]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[#4E535C]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#4E535C] hover:bg-[#F1EFE8] hover:text-[#17191C] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="pt-4">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel,
  cancelLabel,
  danger = true,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel: string;
  cancelLabel: string;
  danger?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[#4E535C] leading-relaxed">{description}</p>
      <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
        <Button variant="outline" onClick={onClose} disabled={loading}>
          {cancelLabel}
        </Button>
        <Button
          variant={danger ? "danger" : "primary"}
          onClick={onConfirm}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#C7C4B8] bg-[#FAF9F5] px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#F1EFE8] text-[#4E535C]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[#17191C]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[#4E535C]">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorBanner({
  title,
  message,
  action,
}: {
  title?: string;
  message: string;
  action?: React.ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col sm:flex-row sm:items-start gap-3 rounded-xl border border-[#F5C2BE] bg-[#FDECEB] p-4 text-[#912018]"
    >
      <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="text-sm font-semibold">{title}</p>}
        <p className="text-sm leading-relaxed">{message}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <p className="sr-only">{label}</p>
      <div className="h-8 w-52 rounded-lg bg-[#E6E3D8] animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 rounded-xl border border-[#DFDDD4] bg-white p-5 space-y-3"
          >
            <div className="h-4 w-24 rounded bg-[#E6E3D8] animate-pulse" />
            <div className="h-7 w-36 rounded bg-[#E6E3D8] animate-pulse" />
          </div>
        ))}
      </div>
      <div className="h-72 rounded-xl border border-[#DFDDD4] bg-white p-5">
        <div className="h-full w-full rounded-lg bg-[#F1EFE8] animate-pulse" />
      </div>
    </div>
  );
}
