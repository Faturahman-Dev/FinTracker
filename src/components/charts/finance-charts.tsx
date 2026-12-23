"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useTheme } from "@/components/theme/theme-provider";
import { formatMoney, parseDecimalToMinor } from "@/lib/money";
import type { CurrencyCode, Locale } from "@/types/database";

export interface ChartCashflowDatum {
  label: string;
  income: number;
  expense: number;
}

export interface ChartCategoryDatum {
  name: string;
  value: number;
  percentage: number;
}

const LIGHT_CATEGORY_COLORS = [
  "#115E3F",
  "#B42318",
  "#1D4ED8",
  "#9A3412",
  "#4B5563",
  "#0F766E",
  "#7C2D12",
  "#3730A3",
];

const DARK_CATEGORY_COLORS = [
  "#34B87E",
  "#EF645B",
  "#60A5FA",
  "#F59E0B",
  "#9CA3AF",
  "#2DD4BF",
  "#FB923C",
  "#818CF8",
];

function formatCompactAxis(val: number, locale: Locale): string {
  const abs = Math.abs(val);
  if (abs >= 1_000_000_000) {
    return `${(val / 1_000_000_000).toFixed(1)}${locale === "id" ? "M" : "B"}`;
  }
  if (abs >= 1_000_000) {
    return `${(val / 1_000_000).toFixed(1)}${locale === "id" ? "Jt" : "M"}`;
  }
  if (abs >= 1_000) {
    return `${(val / 1_000).toFixed(0)}k`;
  }
  return String(val);
}

export function CashflowBarChart({
  data,
  currency,
  locale,
  incomeLabel,
  expenseLabel,
  emptyLabel,
}: {
  data: ChartCashflowDatum[];
  currency: CurrencyCode;
  locale: Locale;
  incomeLabel: string;
  expenseLabel: string;
  emptyLabel: string;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border bg-surface-raised px-4 text-center text-sm text-ink-muted">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--chart-grid)" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: "var(--chart-axis)" }}
            axisLine={{ stroke: "var(--chart-axis-line)" }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCompactAxis(Number(v), locale)}
            tick={{ fontSize: 12, fill: "var(--chart-axis)" }}
            axisLine={false}
            tickLine={false}
            width={54}
          />
          <Tooltip
            cursor={{ fill: "var(--surface-subtle)", opacity: 0.6 }}
            formatter={(value: number | string) =>
              formatMoney(parseDecimalToMinor(Number(value)), currency, locale)
            }
            contentStyle={{
              backgroundColor: "var(--surface)",
              border: "1px solid var(--border)",
              borderRadius: "8px",
              fontSize: "12px",
              color: "var(--ink)",
            }}
            itemStyle={{ color: "var(--ink)" }}
            labelStyle={{ color: "var(--ink-muted)" }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", color: "var(--ink)" }} />
          <Bar
            dataKey="income"
            name={incomeLabel}
            fill="var(--income-bar)"
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
          <Bar
            dataKey="expense"
            name={expenseLabel}
            fill="var(--expense-bar)"
            radius={[4, 4, 0, 0]}
            maxBarSize={36}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CategoryExpenseChart({
  data,
  currency,
  locale,
  emptyLabel,
}: {
  data: ChartCategoryDatum[];
  currency: CurrencyCode;
  locale: Locale;
  emptyLabel: string;
}) {
  const { resolvedTheme } = useTheme();
  const palette =
    resolvedTheme === "dark" ? DARK_CATEGORY_COLORS : LIGHT_CATEGORY_COLORS;

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-border bg-surface-raised px-4 text-center text-sm text-ink-muted">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              cx="50%"
              cy="50%"
              innerRadius={48}
              outerRadius={82}
              paddingAngle={2}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={entry.name}
                  fill={palette[idx % palette.length]}
                  stroke="var(--surface)"
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number | string) =>
                formatMoney(parseDecimalToMinor(Number(value)), currency, locale)
              }
              contentStyle={{
                backgroundColor: "var(--surface)",
                border: "1px solid var(--border)",
                borderRadius: "8px",
                fontSize: "12px",
                color: "var(--ink)",
              }}
              itemStyle={{ color: "var(--ink)" }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-2.5">
        {data.slice(0, 6).map((item, idx) => (
          <li key={item.name} className="flex items-center justify-between gap-2 text-sm">
            <span className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{
                  backgroundColor: palette[idx % palette.length],
                }}
                aria-hidden="true"
              />
              <span className="truncate text-ink">{item.name}</span>
            </span>
            <span className="shrink-0 text-right tabular-money">
              <span className="font-semibold text-ink">
                {formatMoney(parseDecimalToMinor(item.value), currency, locale)}
              </span>
              <span className="ml-1.5 text-xs text-ink-muted">
                ({item.percentage.toFixed(1)}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
