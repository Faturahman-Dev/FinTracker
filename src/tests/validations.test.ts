import { afterEach, describe, expect, it } from "vitest";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import {
  budgetSchema,
  transactionSchema,
  workspaceSchema,
} from "@/lib/validations/schemas";

const ACC_1 = "11111111-1111-4111-8111-111111111111";
const ACC_2 = "22222222-2222-4222-8222-222222222222";
const CAT_1 = "33333333-3333-4333-8333-333333333333";

describe("Validation schemas", () => {
  it("rejects zero or negative transaction amounts", () => {
    const res = transactionSchema.safeParse({
      type: "expense",
      amountInput: "0",
      categoryId: CAT_1,
      accountId: ACC_1,
      transactionDate: "2026-03-10",
    });
    expect(res.success).toBe(false);
  });

  it("rejects transfer to the same account", () => {
    const res = transactionSchema.safeParse({
      type: "transfer",
      amountInput: "500.000",
      accountId: ACC_1,
      destinationAccountId: ACC_1,
      transactionDate: "2026-03-10",
    });
    expect(res.success).toBe(false);
  });

  it("accepts valid transfer between distinct accounts without category", () => {
    const res = transactionSchema.safeParse({
      type: "transfer",
      amountInput: "1.500.000",
      categoryId: null,
      accountId: ACC_1,
      destinationAccountId: ACC_2,
      transactionDate: "2026-03-10",
      description: "Pindah dana",
    });
    expect(res.success).toBe(true);
  });

  it("rejects budget when end date precedes start date", () => {
    const res = budgetSchema.safeParse({
      categoryId: null,
      amountInput: "2.000.000",
      periodType: "custom",
      startDate: "2026-04-15",
      endDate: "2026-04-01",
    });
    expect(res.success).toBe(false);
  });

  it("validates workspace settings cleanly", () => {
    const res = workspaceSchema.safeParse({
      name: "Usaha Kopi",
      type: "business",
      currency: "IDR",
      timezone: "Asia/Jakarta",
    });
    expect(res.success).toBe(true);
  });
});

describe("Supabase env security guardrail", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalKey;
  });

  it("refuses sb_secret_ keys in browser-exposed NEXT_PUBLIC_SUPABASE_ANON_KEY", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co/rest/v1/";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "sb_secret_dummy_value_for_test";
    const status = getSupabaseEnvStatus();
    expect(status.configured).toBe(false);
    expect(status.url).toBe("https://example.supabase.co");
    expect(status.error).toContain("sb_secret_");
  });

  it("normalizes trailing /rest/v1/ when publishable key is supplied", () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co/rest/v1/";
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "sb_publishable_dummy_value_for_test";
    const status = getSupabaseEnvStatus();
    expect(status.configured).toBe(true);
    expect(status.url).toBe("https://example.supabase.co");
  });
});
