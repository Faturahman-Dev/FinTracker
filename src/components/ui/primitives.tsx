"use client";

import React, { useEffect, useId } from "react";
import { AlertCircle, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "cobalt" | "secondary" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "ft-cta-mint font-semibold border border-transparent disabled:opacity-55",
  cobalt:
    "ft-cta-cobalt font-semibold border border-transparent disabled:opacity-55",
  secondary:
    "ft-btn bg-[var(--ft-surface-elevated)] text-[var(--ft-ink)] hover:border-[var(--ft-transfer)] border border-[var(--ft-border)] disabled:opacity-55",
  outline:
    "ft-btn bg-[var(--ft-surface)] text-[var(--ft-ink)] hover:bg-[var(--ft-surface-elevated)] border border-[var(--ft-border-strong)] disabled:opacity-55",
  ghost:
    "ft-btn bg-transparent text-[var(--ft-ink-soft)] hover:bg-[var(--ft-surface-elevated)] hover:text-[var(--ft-ink)] border border-transparent disabled:opacity-55",
  danger:
    "ft-btn bg-[#DC2626] text-white hover:bg-[#B91C1C] border border-transparent disabled:opacity-55",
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
        "inline-flex items-center justify-center gap-2 rounded-lg font-medium cursor-pointer disabled:cursor-not-allowed",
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
        "w-full min-h-11 rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-3 py-2 text-sm text-[var(--ft-ink)] placeholder:text-[var(--ft-placeholder)] transition-colors focus:border-[var(--ft-income)] disabled:opacity-65",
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
        "w-full rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-3 py-2 text-sm text-[var(--ft-ink)] placeholder:text-[var(--ft-placeholder)] transition-colors focus:border-[var(--ft-income)] disabled:opacity-65",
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
        "w-full min-h-11 rounded-lg border border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-3 py-2 text-sm text-[var(--ft-ink)] transition-colors focus:border-[var(--ft-income)] disabled:opacity-65",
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
      className={cn("block text-sm font-medium text-[var(--ft-ink-soft)] mb-1.5", className)}
    >
      {children}
      {required && (
        <span className="text-[var(--ft-expense)] ml-0.5" aria-hidden="true">
          *
        </span>
      )}
    </label>
  );
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 text-xs font-medium text-[var(--ft-expense)]">
      {message}
    </p>
  );
}

export function Card({
  className,
  interactive = true,
  children,
}: {
  className?: string;
  interactive?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface)] p-5 print-clean-card",
        interactive && "ft-card-interactive",
        className
      )}
    >
      {children}
    </div>
  );
}

type BadgeTone = "neutral" | "income" | "expense" | "transfer" | "warning";

const BADGE_STYLES: Record<BadgeTone, string> = {
  neutral:
    "bg-[var(--ft-surface-elevated)] text-[var(--ft-ink-soft)] border-[var(--ft-border)]",
  income:
    "bg-[var(--ft-income-bg)] text-[var(--ft-income)] border-[var(--ft-income-border)]",
  expense:
    "bg-[var(--ft-expense-bg)] text-[var(--ft-expense)] border-[var(--ft-expense-border)]",
  transfer:
    "bg-[var(--ft-transfer-bg)] text-[var(--ft-transfer)] border-[var(--ft-transfer-border)]",
  warning:
    "bg-[var(--ft-warning-bg)] text-[var(--ft-warning)] border-[var(--ft-warning-border)]",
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
        "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-transform duration-150 hover:scale-[1.03]",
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={cn(
          "w-full rounded-xl border border-[var(--ft-border-strong)] bg-[var(--ft-surface)] p-6 shadow-2xl my-auto max-h-[90dvh] overflow-y-auto",
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[var(--ft-border)]">
          <div>
            <h2 id={titleId} className="text-lg font-semibold text-[var(--ft-ink)]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-sm text-[var(--ft-ink-muted)]">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="ft-btn inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--ft-ink-muted)] hover:bg-[var(--ft-surface-elevated)] hover:text-[var(--ft-ink)] cursor-pointer"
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
      <p className="text-sm text-[var(--ft-ink-muted)] leading-relaxed">{description}</p>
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
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-6 py-12 text-center">
      {icon && (
        <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[var(--ft-surface-elevated)] text-[var(--ft-transfer)]">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-[var(--ft-ink)]">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-[var(--ft-ink-muted)]">{description}</p>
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
      className="flex flex-col sm:flex-row sm:items-start gap-3 rounded-xl border border-[var(--ft-expense-border)] bg-[var(--ft-expense-bg)] p-4 text-[var(--ft-expense)]"
    >
      <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        {title && <p className="text-sm font-semibold">{title}</p>}
        <p className="text-sm leading-relaxed break-words [overflow-wrap:anywhere]">{message}</p>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-6" role="status" aria-live="polite">
      <p className="sr-only">{label}</p>
      <div className="h-8 w-52 rounded-lg bg-[var(--ft-surface-elevated)] animate-pulse" />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((n) => (
          <div
            key={n}
            className="h-28 rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface)] p-5 space-y-3"
          >
            <div className="h-4 w-24 rounded bg-[var(--ft-surface-elevated)] animate-pulse" />
            <div className="h-7 w-36 rounded bg-[var(--ft-surface-elevated)] animate-pulse" />
          </div>
        ))}
      </div>
      <div className="h-72 rounded-xl border border-[var(--ft-border)] bg-[var(--ft-surface)] p-5">
        <div className="h-full w-full rounded-lg bg-[var(--ft-surface-alt)] animate-pulse" />
      </div>
    </div>
  );
}
