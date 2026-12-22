import { z } from "zod";
import { minorToDecimalString, parseLocalizedMoneyInput } from "@/lib/money";

export const loginSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  password: z.string().min(6, "Kata sandi minimal 6 karakter"),
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
    email: z.string().trim().email("Format email tidak valid"),
    password: z.string().min(8, "Kata sandi minimal 8 karakter"),
    confirmPassword: z.string().min(8, "Konfirmasi kata sandi minimal 8 karakter"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Kata sandi minimal 8 karakter"),
    confirmPassword: z.string().min(8, "Konfirmasi kata sandi minimal 8 karakter"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["confirmPassword"],
  });

export const workspaceSchema = z.object({
  name: z.string().trim().min(1, "Nama workspace wajib diisi").max(80),
  type: z.enum(["personal", "business", "project", "other"]),
  currency: z.enum(["IDR", "USD", "SGD", "EUR"]),
  timezone: z.string().trim().min(1).max(64),
});

export const onboardingWorkspaceSchema = workspaceSchema.extend({
  initialAccountName: z.string().trim().max(60).optional(),
  initialAccountType: z
    .enum(["cash", "bank", "ewallet", "business_account", "other"])
    .optional(),
  initialBalanceInput: z.string().optional(),
});

export const accountSchema = z.object({
  name: z.string().trim().min(1, "Nama akun wajib diisi").max(60),
  type: z.enum(["cash", "bank", "ewallet", "business_account", "other"]),
  openingBalanceInput: z.string().min(1, "Saldo awal wajib diisi"),
  isActive: z.boolean().optional(),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Nama kategori wajib diisi").max(60),
  type: z.enum(["income", "expense"]),
  icon: z.string().trim().min(1).max(40),
});

export const transactionSchema = z
  .object({
    type: z.enum(["income", "expense", "transfer"]),
    amountInput: z.string().min(1, "Nominal wajib diisi"),
    categoryId: z.string().uuid().nullable().optional(),
    accountId: z.string().uuid("Pilih akun yang valid"),
    destinationAccountId: z.string().uuid().nullable().optional(),
    transactionDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal harus YYYY-MM-DD"),
    description: z.string().trim().max(500).optional().default(""),
    status: z.enum(["posted", "voided"]).default("posted"),
  })
  .superRefine((val, ctx) => {
    const parsedMinor = parseLocalizedMoneyInput(val.amountInput, "id");
    if (parsedMinor === null || parsedMinor <= BigInt(0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountInput"],
        message: "Nominal harus lebih besar dari nol",
      });
    }

    if (val.type === "transfer") {
      if (!val.destinationAccountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["destinationAccountId"],
          message: "Pilih akun tujuan transfer",
        });
      } else if (val.destinationAccountId === val.accountId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["destinationAccountId"],
          message: "Akun tujuan harus berbeda dari akun asal",
        });
      }
    } else if (!val.categoryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["categoryId"],
        message: "Kategori wajib dipilih untuk pemasukan atau pengeluaran",
      });
    }
  });

export const budgetSchema = z
  .object({
    categoryId: z.string().uuid().nullable().optional(),
    amountInput: z.string().min(1, "Batas anggaran wajib diisi"),
    periodType: z.enum(["monthly", "custom"]),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal mulai tidak valid"),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal akhir tidak valid"),
  })
  .superRefine((val, ctx) => {
    const parsedMinor = parseLocalizedMoneyInput(val.amountInput, "id");
    if (parsedMinor === null || parsedMinor <= BigInt(0)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["amountInput"],
        message: "Nominal anggaran harus lebih besar dari nol",
      });
    }
    if (val.endDate < val.startDate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["endDate"],
        message: "Tanggal akhir tidak boleh sebelum tanggal mulai",
      });
    }
  });

export const profileSchema = z.object({
  fullName: z.string().trim().min(2, "Nama minimal 2 karakter").max(80),
  preferredLocale: z.enum(["id", "en"]),
  dateFormat: z.enum(["dd MMM yyyy", "dd/MM/yyyy", "yyyy-MM-dd"]),
});

export const inviteMemberSchema = z.object({
  email: z.string().trim().email("Format email tidak valid"),
  role: z.enum(["owner", "member"]),
});

export function parsePositiveAmountDecimal(
  amountInput: string,
  locale: "id" | "en" = "id"
): string | null {
  const minor = parseLocalizedMoneyInput(amountInput, locale);
  if (minor === null || minor <= BigInt(0)) return null;
  return minorToDecimalString(minor);
}

export function parseSignedAmountDecimal(
  amountInput: string,
  locale: "id" | "en" = "id"
): string | null {
  const minor = parseLocalizedMoneyInput(amountInput, locale);
  if (minor === null) return null;
  return minorToDecimalString(minor);
}
