"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Layers } from "lucide-react";

import { formatINR } from "@/features/billing/bill-formatters";
import { cn } from "@/lib/utils";

export interface ReportTrendBar {
  key: string;
  shortLabel: string;
  fullLabel: string;
  value: number;
  count: number;
}

type ReportTrendChartProps = {
  title: string;
  subtitle: string;
  bars: ReportTrendBar[];
  emptyMessage?: string;
};

export function ReportTrendChart({
  title,
  subtitle,
  bars,
  emptyMessage = "No settled sales recorded in the selected date period.",
}: ReportTrendChartProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const visibleBars = bars.slice(-14);
  const maxSales = Math.max(...visibleBars.map((b) => b.value), 0);
  const totalSales = bars.reduce((s, b) => s + b.value, 0);
  const activeBar =
    visibleBars.find((b) => b.key === hoveredKey) ??
    visibleBars[visibleBars.length - 1] ??
    null;

  return (
    <section className="stat-card-erp flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-3.5 dark:border-[#343A40]">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-[#A11D20] financial-value dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          {formatINR(totalSales)}
        </span>
      </div>

      <div className="p-5">
        {visibleBars.length === 0 || maxSales <= 0 ? (
          <div className="flex h-52 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500 dark:border-[#343A40] dark:text-slate-400">
            <BarChart3
              size={24}
              className="mb-2 text-slate-300 dark:text-slate-600"
            />
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              No chart data available
            </p>
            <p className="mt-0.5 max-w-sm">{emptyMessage}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {activeBar && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3 py-2 text-xs dark:border-[#343A40] dark:bg-[#141619]">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  {activeBar.fullLabel}
                </span>
                <span className="font-bold text-[#A11D20] financial-value dark:text-red-400">
                  {formatINR(activeBar.value)} · {activeBar.count}{" "}
                  {activeBar.count === 1 ? "bill" : "bills"}
                </span>
              </div>
            )}

            <div className="flex h-44 items-end gap-2 pt-4">
              {visibleBars.map((bar) => {
                const heightPct =
                  maxSales > 0 ? Math.max(8, (bar.value / maxSales) * 100) : 0;
                const isActive = activeBar?.key === bar.key;
                return (
                  <button
                    key={bar.key}
                    type="button"
                    onMouseEnter={() => setHoveredKey(bar.key)}
                    onFocus={() => setHoveredKey(bar.key)}
                    aria-label={`${bar.fullLabel}: ${formatINR(bar.value)}`}
                    className="group flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-1.5 focus-visible:outline-none"
                  >
                    <div className="flex w-full flex-1 items-end justify-center">
                      <div
                        style={{ height: `${heightPct}%` }}
                        className={cn(
                          "w-full max-w-[34px] rounded-t-md transition-all duration-150 motion-reduce:transition-none",
                          isActive
                            ? "bg-[#A11D20] dark:bg-red-500"
                            : "bg-[#A11D20]/70 group-hover:bg-[#A11D20] dark:bg-red-500/65 dark:group-hover:bg-red-500"
                        )}
                      />
                    </div>
                    <span className="w-full truncate text-center text-[10px] font-medium text-slate-500 financial-value dark:text-slate-400">
                      {bar.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export interface HorizontalShareRow {
  key: string;
  label: string;
  valueDisplay: string;
  subLabel?: string;
  percent: number;
  barClass?: string;
}

type ReportShareListCardProps = {
  title: string;
  subtitle: string;
  rows: HorizontalShareRow[];
  viewAllHref?: string;
  emptyTitle?: string;
  emptyDescription?: string;
};

export function ReportShareListCard({
  title,
  subtitle,
  rows,
  viewAllHref,
  emptyTitle = "No records in selected period",
  emptyDescription = "Try widening the date range or recording counter bills.",
}: ReportShareListCardProps) {
  return (
    <section className="stat-card-erp flex flex-col overflow-hidden">
      <div className="flex items-center justify-between gap-2 border-b border-slate-200/80 px-5 py-3.5 dark:border-[#343A40]">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>

        {viewAllHref && (
          <Link
            href={viewAllHref}
            className="report-no-print inline-flex items-center gap-1 text-xs font-semibold text-[#A11D20] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:text-red-400"
          >
            <span>Open Report</span>
            <ArrowRight size={13} />
          </Link>
        )}
      </div>

      <div className="flex-1 p-5">
        {rows.length === 0 ? (
          <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-xs text-slate-500 dark:border-[#343A40] dark:text-slate-400">
            <Layers
              size={22}
              className="mb-2 text-slate-300 dark:text-slate-600"
            />
            <p className="font-semibold text-slate-700 dark:text-slate-200">
              {emptyTitle}
            </p>
            <p className="mt-0.5 max-w-xs">{emptyDescription}</p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {rows.map((row) => {
              const clamped = Math.min(100, Math.max(0, row.percent));
              return (
                <div key={row.key} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-800 dark:text-slate-100">
                        {row.label}
                      </span>
                      {row.subLabel && (
                        <span className="ml-2 text-[11px] text-slate-500 financial-value dark:text-slate-400">
                          {row.subLabel}
                        </span>
                      )}
                    </div>
                    <div className="shrink-0 font-bold text-slate-900 financial-value dark:text-white">
                      {row.valueDisplay}{" "}
                      <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                        ({clamped.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#252A30]">
                    <div
                      style={{ width: `${clamped}%` }}
                      className={cn(
                        "h-full rounded-full transition-[width] duration-200 motion-reduce:transition-none",
                        row.barClass ?? "bg-[#A11D20] dark:bg-red-500"
                      )}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
