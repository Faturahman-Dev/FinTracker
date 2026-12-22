import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { buildCsvDocument } from "@/lib/formatters/csv";
import { WORKSPACE_COOKIE } from "@/lib/i18n/config";
import { minorToDecimalString, parseDecimalToMinor } from "@/lib/money";
import { getSupabaseEnvStatus } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";
import type { Account, Category, Transaction } from "@/types/database";

export async function GET(request: Request) {
  const env = getSupabaseEnvStatus();
  if (!env.configured) {
    return NextResponse.json({ error: env.error }, { status: 503 });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const cookieStore = await cookies();
  const requestedWsId =
    searchParams.get("workspaceId") ?? cookieStore.get(WORKSPACE_COOKIE)?.value;

  if (!requestedWsId) {
    return NextResponse.json({ error: "No active workspace selected" }, { status: 400 });
  }

  // Server-side authorization check (in addition to RLS)
  const { data: membership } = await supabase
    .from("workspace_members")
    .select("workspace_id, workspace:workspaces(name, currency)")
    .eq("workspace_id", requestedWsId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!membership) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const type = searchParams.get("type");
  const categoryId = searchParams.get("categoryId");
  const accountId = searchParams.get("accountId");
  const status = searchParams.get("status");

  let txQuery = supabase
    .from("transactions")
    .select("*")
    .eq("workspace_id", requestedWsId)
    .order("transaction_date", { ascending: false })
    .order("created_at", { ascending: false });

  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) {
    txQuery = txQuery.gte("transaction_date", from);
  }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    txQuery = txQuery.lte("transaction_date", to);
  }
  if (type && ["income", "expense", "transfer"].includes(type)) {
    txQuery = txQuery.eq("type", type);
  }
  if (categoryId && categoryId !== "all") {
    txQuery = txQuery.eq("category_id", categoryId);
  }
  if (accountId && accountId !== "all") {
    txQuery = txQuery.or(
      `account_id.eq.${accountId},destination_account_id.eq.${accountId}`
    );
  }
  if (status && ["posted", "voided"].includes(status)) {
    txQuery = txQuery.eq("status", status);
  }

  const [txRes, accRes, catRes] = await Promise.all([
    txQuery,
    supabase.from("accounts").select("*").eq("workspace_id", requestedWsId),
    supabase.from("categories").select("*").eq("workspace_id", requestedWsId),
  ]);

  if (txRes.error) {
    return NextResponse.json({ error: txRes.error.message }, { status: 500 });
  }

  const transactions = (txRes.data ?? []) as Transaction[];
  const accMap = new Map(((accRes.data ?? []) as Account[]).map((a) => [a.id, a.name]));
  const catMap = new Map(((catRes.data ?? []) as Category[]).map((c) => [c.id, c.name]));

  const headers = [
    "Date",
    "Type",
    "Category",
    "Account",
    "Destination Account",
    "Amount",
    "Status",
    "Description",
    "Created At",
  ];

  const rows = transactions.map((tx) => [
    tx.transaction_date,
    tx.type,
    tx.category_id ? (catMap.get(tx.category_id) ?? "") : "",
    accMap.get(tx.account_id) ?? "",
    tx.destination_account_id ? (accMap.get(tx.destination_account_id) ?? "") : "",
    minorToDecimalString(parseDecimalToMinor(tx.amount)),
    tx.status,
    tx.description,
    tx.created_at,
  ]);

  const csv = buildCsvDocument(headers, rows);
  const wsObj = membership.workspace as unknown as { name?: string } | null;
  const safeSlug = (wsObj?.name ?? "workspace")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40);
  const suffix = from && to ? `${from}_to_${to}` : "all";

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="fintracker-${safeSlug || "export"}-${suffix}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
