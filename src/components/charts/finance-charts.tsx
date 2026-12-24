"use client";

import React from "react";
import {
  Area,
  AreaChart,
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

const DARK_COLORS = [
  "#2EE5A8",
  "#38BDF8",
  "#FF7B89",
  "#FBBF24",
  "#818CF8",
  "#2DD4BF",
  "#FB923C",
  "#60A5FA",
];

const LIGHT_COLORS = [
  "#0A7355",
  "#0369A1",
  "#C81E3A",
  "#B45309",
  "#4F46E5",
  "#0F766E",
  "#C2410C",
  "#1D4ED8",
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
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";

  const incomeColor = isLight ? "#0A7355" : "#2EE5A8";
  const expenseColor = isLight ? "#0369A1" : "#38BDF8";
  const gridColor = isLight ? "#DCE6F2" : "#1E324B";
  const tickColor = isLight ? "#475569" : "#94A3B8";
  const tooltipBg = isLight ? "#FFFFFF" : "#0A1525";
  const tooltipBorder = isLight ? "#D6E1EE" : "#29405E";
  const tooltipText = isLight ? "#0B172A" : "#F8FAFC";

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-4 text-center text-sm text-[var(--ft-ink-muted)]">
        {emptyLabel}
      </div>
    );
  }

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 4 }}>
          <defs>
            <linearGradient id="ftIncomeFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={incomeColor} stopOpacity={0.32} />
              <stop offset="95%" stopColor={incomeColor} stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="ftExpenseFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={expenseColor} stopOpacity={0.26} />
              <stop offset="95%" stopColor={expenseColor} stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 12, fill: tickColor }}
            axisLine={{ stroke: gridColor }}
            tickLine={false}
          />
          <YAxis
            tickFormatter={(v) => formatCompactAxis(Number(v), locale)}
            tick={{ fontSize: 12, fill: tickColor }}
            axisLine={false}
            tickLine={false}
            width={56}
          />
          <Tooltip
            formatter={(value: number | string) =>
              formatMoney(parseDecimalToMinor(Number(value)), currency, locale)
            }
            contentStyle={{
              backgroundColor: tooltipBg,
              border: `1px solid ${tooltipBorder}`,
              borderRadius: "10px",
              fontSize: "12px",
              color: tooltipText,
            }}
            itemStyle={{ color: tooltipText }}
            labelStyle={{ color: tickColor, marginBottom: 4 }}
          />
          <Legend wrapperStyle={{ fontSize: "12px", color: tickColor }} />
          <Area
            type="monotone"
            dataKey="income"
            name={incomeLabel}
            stroke={incomeColor}
            strokeWidth={2.5}
            fill="url(#ftIncomeFill)"
            dot={{ r: 3.5, fill: incomeColor, strokeWidth: 0 }}
            activeDot={{ r: 5.5, fill: incomeColor, stroke: tooltipBg, strokeWidth: 2 }}
          />
          <Area
            type="monotone"
            dataKey="expense"
            name={expenseLabel}
            stroke={expenseColor}
            strokeWidth={2.5}
            fill="url(#ftExpenseFill)"
            dot={{ r: 3.5, fill: expenseColor, strokeWidth: 0 }}
            activeDot={{ r: 5.5, fill: expenseColor, stroke: tooltipBg, strokeWidth: 2 }}
          />
        </AreaChart>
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
  const isLight = resolvedTheme === "light";
  const palette = isLight ? LIGHT_COLORS : DARK_COLORS;
  const strokeBg = isLight ? "#FFFFFF" : "#0E1A2B";
  const tooltipBg = isLight ? "#FFFFFF" : "#0A1525";
  const tooltipBorder = isLight ? "#D6E1EE" : "#29405E";
  const tooltipText = isLight ? "#0B172A" : "#F8FAFC";

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-[var(--ft-border-strong)] bg-[var(--ft-surface-alt)] px-4 text-center text-sm text-[var(--ft-ink-muted)]">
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
              innerRadius={50}
              outerRadius={82}
              paddingAngle={3}
            >
              {data.map((entry, idx) => (
                <Cell
                  key={entry.name}
                  fill={palette[idx % palette.length]}
                  stroke={strokeBg}
                  strokeWidth={2}
                />
              ))}
            </Pie>
            <Tooltip
              formatter={(value: number | string) =>
                formatMoney(parseDecimalToMinor(Number(value)), currency, locale)
              }
              contentStyle={{
                backgroundColor: tooltipBg,
                border: `1px solid ${tooltipBorder}`,
                borderRadius: "10px",
                fontSize: "12px",
                color: tooltipText,
              }}
              itemStyle={{ color: tooltipText }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <ul className="space-y-2.5">
        {data.slice(0, 6).map((item, idx) => (
          <li
            key={item.name}
            className="ft-row-interactive flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm"
          >
            <span className="flex items-center gap-2 min-w-0">
              <span
                className="h-2.5 w-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: palette[idx % palette.length] }}
                aria-hidden="true"
              />
              <span className="truncate text-[var(--ft-ink-soft)]">{item.name}</span>
            </span>
            <span className="shrink-0 text-right tabular-money">
              <span className="font-semibold text-[var(--ft-ink)]">
                {formatMoney(parseDecimalToMinor(item.value), currency, locale)}
              </span>
              <span className="ml-1.5 text-xs text-[var(--ft-ink-muted)]">
                ({item.percentage.toFixed(1)}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Animated circular radial progress ring with smooth draw-in and hover lift.
 */
export function BudgetRadialRing({
  percent,
  status,
  size = 72,
}: {
  percent: number;
  status: "safe" | "warning" | "exceeded";
  size?: number;
}) {
  const clamped = Math.min(100, Math.max(0, percent));
  const strokeWidth = 6;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (clamped / 100) * circumference;

  const strokeColor =
    status === "exceeded"
      ? "var(--ft-expense)"
      : status === "warning"
        ? "var(--ft-warning)"
        : "var(--ft-income)";

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0 transition-transform duration-200 hover:scale-105"
      style={{ width: size, height: size }}
    >
      <svg className="-rotate-90" width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--ft-ring-track)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ "--ring-circumference": circumference } as React.CSSProperties}
          className="ft-ring-progress transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <span className="absolute text-xs font-bold tabular-money text-[var(--ft-ink)]">
        {Math.round(percent)}%
      </span>
    </div>
  );
}
