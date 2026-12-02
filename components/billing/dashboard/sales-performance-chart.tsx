"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart3,
  Minus,
  Plus,
} from "lucide-react";

import type { CompletedBillRecord } from "@/features/billing/bill.types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type SalesPeriod = "today" | "week" | "month";

interface SalesBucket {
  id: string;
  shortLabel: string;
  fullLabel: string;
  sales: number;
  billCount: number;
  isCurrent?: boolean;
}

interface ComparisonSummary {
  previousLabel: string;
  previousSales: number;
  previousCount: number;
  hasPreviousData: boolean;
  percentChange: number | null;
}

interface SalesPerformanceChartProps {
  bills: CompletedBillRecord[];
  isClient: boolean;
}

function formatINR(value: number): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactINR(value: number): string {
  if (value === 0) return "₹0";
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}k`;
  return `₹${Math.round(value)}`;
}

const PERIOD_LABELS: Record<SalesPeriod, string> = {
  today: "Today",
  week: "This Week",
  month: "This Month",
};

export function SalesPerformanceChart({
  bills,
  isClient,
}: SalesPerformanceChartProps) {
  const [period, setPeriod] = useState<SalesPeriod>("week");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const { buckets, totalSales, totalBills, subtitle, comparison, todayDayNum } =
    useMemo(() => {
      if (!isClient) {
        return {
          buckets: [] as SalesBucket[],
          totalSales: 0,
          totalBills: 0,
          subtitle: "Loading sales records...",
          comparison: {
            previousLabel: "Previous period",
            previousSales: 0,
            previousCount: 0,
            hasPreviousData: false,
            percentChange: null,
          } satisfies ComparisonSummary,
          todayDayNum: 0,
        };
      }

      const paidBills = bills.filter((b) => b.status === "Paid");
      const now = new Date();
      const year = now.getFullYear();
      const month = now.getMonth();
      const dayOfMonth = now.getDate();
      const currentDayNum = dayOfMonth;
      const todayStart = new Date(year, month, dayOfMonth, 0, 0, 0, 0).getTime();

      if (period === "today") {
        const todayEnd = new Date(year, month, dayOfMonth, 23, 59, 59, 999).getTime();
        const yesterdayStart = new Date(
          year,
          month,
          dayOfMonth - 1,
          0,
          0,
          0,
          0
        ).getTime();
        const yesterdayEnd = new Date(
          year,
          month,
          dayOfMonth - 1,
          23,
          59,
          59,
          999
        ).getTime();

        const todayBills = paidBills.filter((b) => {
          const t = new Date(b.createdAt).getTime();
          return !isNaN(t) && t >= todayStart && t <= todayEnd;
        });

        const yesterdayBills = paidBills.filter((b) => {
          const t = new Date(b.createdAt).getTime();
          return !isNaN(t) && t >= yesterdayStart && t <= yesterdayEnd;
        });

        const currentTotal = todayBills.reduce((s, b) => s + b.total, 0);
        const prevTotal = yesterdayBills.reduce((s, b) => s + b.total, 0);
        const hasPrev = yesterdayBills.length > 0 && prevTotal > 0;
        const pct = hasPrev
          ? ((currentTotal - prevTotal) / prevTotal) * 100
          : null;

        const shifts: {
          id: string;
          shortLabel: string;
          fullLabel: string;
          minHour: number;
          maxHour: number;
        }[] = [
          {
            id: "early",
            shortLabel: "12a–8a",
            fullLabel: "Early Hours (12 AM – 8 AM)",
            minHour: 0,
            maxHour: 8,
          },
          {
            id: "breakfast",
            shortLabel: "8a–11a",
            fullLabel: "Morning (8 AM – 11 AM)",
            minHour: 8,
            maxHour: 11,
          },
          {
            id: "lunch",
            shortLabel: "11a–3p",
            fullLabel: "Lunch (11 AM – 3 PM)",
            minHour: 11,
            maxHour: 15,
          },
          {
            id: "snacks",
            shortLabel: "3p–6p",
            fullLabel: "Evening Snacks (3 PM – 6 PM)",
            minHour: 15,
            maxHour: 18,
          },
          {
            id: "dinner",
            shortLabel: "6p–12a",
            fullLabel: "Dinner (6 PM – 12 AM)",
            minHour: 18,
            maxHour: 24,
          },
        ];

        const currentHour = now.getHours();
        const shiftBuckets: SalesBucket[] = shifts.map((s) => ({
          id: s.id,
          shortLabel: s.shortLabel,
          fullLabel: s.fullLabel,
          sales: 0,
          billCount: 0,
          isCurrent: currentHour >= s.minHour && currentHour < s.maxHour,
        }));

        todayBills.forEach((b) => {
          const h = new Date(b.createdAt).getHours();
          const idx = shifts.findIndex((s) => h >= s.minHour && h < s.maxHour);
          if (idx >= 0) {
            shiftBuckets[idx].sales += b.total;
            shiftBuckets[idx].billCount += 1;
          }
        });

        return {
          buckets: shiftBuckets,
          totalSales: currentTotal,
          totalBills: todayBills.length,
          subtitle: "Hourly service breakdown for today",
          comparison: {
            previousLabel: "vs yesterday",
            previousSales: prevTotal,
            previousCount: yesterdayBills.length,
            hasPreviousData: yesterdayBills.length > 0,
            percentChange: pct,
          } satisfies ComparisonSummary,
          todayDayNum: currentDayNum,
        };
      }

      if (period === "week") {
        const result: SalesBucket[] = [];
        let sumSales = 0;
        let sumBills = 0;

        for (let offset = 6; offset >= 0; offset--) {
          const day = new Date(now);
          day.setDate(now.getDate() - offset);
          const start = new Date(
            day.getFullYear(),
            day.getMonth(),
            day.getDate(),
            0,
            0,
            0,
            0
          ).getTime();
          const end = new Date(
            day.getFullYear(),
            day.getMonth(),
            day.getDate(),
            23,
            59,
            59,
            999
          ).getTime();

          const dayBills = paidBills.filter((b) => {
            const t = new Date(b.createdAt).getTime();
            return !isNaN(t) && t >= start && t <= end;
          });

          const dayTotal = dayBills.reduce((s, b) => s + b.total, 0);
          sumSales += dayTotal;
          sumBills += dayBills.length;

          const isToday = offset === 0;
          const shortDay = isToday
            ? "Today"
            : day.toLocaleDateString("en-IN", { weekday: "short" });
          const fullDay = day.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
          });

          result.push({
            id: `day-${offset}`,
            shortLabel: shortDay,
            fullLabel: isToday ? `Today · ${fullDay}` : fullDay,
            sales: dayTotal,
            billCount: dayBills.length,
            isCurrent: isToday,
          });
        }

        const prevWeekStart = new Date(
          year,
          month,
          dayOfMonth - 13,
          0,
          0,
          0,
          0
        ).getTime();
        const prevWeekEnd = new Date(
          year,
          month,
          dayOfMonth - 7,
          23,
          59,
          59,
          999
        ).getTime();
        const prevWeekBills = paidBills.filter((b) => {
          const t = new Date(b.createdAt).getTime();
          return !isNaN(t) && t >= prevWeekStart && t <= prevWeekEnd;
        });
        const prevWeekSales = prevWeekBills.reduce((s, b) => s + b.total, 0);
        const hasPrev = prevWeekBills.length > 0 && prevWeekSales > 0;
        const pct = hasPrev
          ? ((sumSales - prevWeekSales) / prevWeekSales) * 100
          : null;

        return {
          buckets: result,
          totalSales: sumSales,
          totalBills: sumBills,
          subtitle: "Daily counter sales across the last 7 days",
          comparison: {
            previousLabel: "vs prev 7d",
            previousSales: prevWeekSales,
            previousCount: prevWeekBills.length,
            hasPreviousData: prevWeekBills.length > 0,
            percentChange: pct,
          } satisfies ComparisonSummary,
          todayDayNum: currentDayNum,
        };
      }

      // "month" — current calendar month (1..daysInMonth)
      const daysInMonth = new Date(year, month + 1, 0).getDate();
      const todayDate = dayOfMonth;

      const monthBills = paidBills.filter((b) => {
        const d = new Date(b.createdAt);
        return (
          !isNaN(d.getTime()) &&
          d.getFullYear() === year &&
          d.getMonth() === month
        );
      });

      const prevMonthYear = month === 0 ? year - 1 : year;
      const prevMonthIdx = month === 0 ? 11 : month - 1;
      const prevMonthBills = paidBills.filter((b) => {
        const d = new Date(b.createdAt);
        return (
          !isNaN(d.getTime()) &&
          d.getFullYear() === prevMonthYear &&
          d.getMonth() === prevMonthIdx
        );
      });

      const currentMonthSales = monthBills.reduce((s, b) => s + b.total, 0);
      const prevMonthSales = prevMonthBills.reduce((s, b) => s + b.total, 0);
      const hasPrevMonth = prevMonthBills.length > 0 && prevMonthSales > 0;
      const monthPct = hasPrevMonth
        ? ((currentMonthSales - prevMonthSales) / prevMonthSales) * 100
        : null;

      const dayTotals = Array.from({ length: daysInMonth }, (_, idx) => ({
        sales: 0,
        billCount: 0,
        dayNum: idx + 1,
      }));

      monthBills.forEach((b) => {
        const dayNum = new Date(b.createdAt).getDate();
        if (dayTotals[dayNum - 1]) {
          dayTotals[dayNum - 1].sales += b.total;
          dayTotals[dayNum - 1].billCount += 1;
        }
      });

      const monthName = now.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      });

      const result: SalesBucket[] = dayTotals.map((entry) => {
        const d = new Date(year, month, entry.dayNum);
        return {
          id: `m-${entry.dayNum}`,
          shortLabel: String(entry.dayNum),
          fullLabel: d.toLocaleDateString("en-IN", {
            weekday: "short",
            day: "2-digit",
            month: "short",
            year: "numeric",
          }),
          sales: entry.sales,
          billCount: entry.billCount,
          isCurrent: entry.dayNum === todayDate,
        };
      });

      return {
        buckets: result,
        totalSales: currentMonthSales,
        totalBills: monthBills.length,
        subtitle: `Daily sales breakdown for ${monthName}`,
        comparison: {
          previousLabel: "vs prev month",
          previousSales: prevMonthSales,
          previousCount: prevMonthBills.length,
          hasPreviousData: prevMonthBills.length > 0,
          percentChange: monthPct,
        } satisfies ComparisonSummary,
        todayDayNum: currentDayNum,
      };
    }, [bills, period, isClient]);

  const maxSales = useMemo(() => {
    const rawMax = Math.max(0, ...buckets.map((b) => b.sales));
    if (rawMax === 0) return 100;
    const step =
      rawMax <= 200
        ? 100
        : rawMax <= 1000
        ? 200
        : rawMax <= 4000
        ? 400
        : rawMax <= 10000
        ? 1000
        : 2000;
    return Math.ceil(rawMax / step) * step;
  }, [buckets]);

  const hasData = totalBills > 0 && buckets.some((b) => b.sales > 0);
  const hoveredBucket =
    hoveredIndex !== null ? buckets[hoveredIndex] ?? null : null;

  // Compact responsive SVG geometry with legible mobile & desktop scaling
  const CHART_W = 540;
  const CHART_H = 162;
  const PAD_LEFT = 44;
  const PAD_RIGHT = 8;
  const PAD_TOP = 19;
  const PAD_BOTTOM = 22;
  const PLOT_W = CHART_W - PAD_LEFT - PAD_RIGHT;
  const PLOT_H = CHART_H - PAD_TOP - PAD_BOTTOM;

  const yTicks = [maxSales, maxSales * 0.5, 0];

  const handlePeriodChange = (next: SalesPeriod) => {
    setPeriod(next);
    setHoveredIndex(null);
  };

  const renderComparisonBadge = () => {
    if (!comparison.hasPreviousData || comparison.percentChange === null) {
      return (
        <span
          title={`Comparison benchmark: ${comparison.previousLabel}`}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100/80 px-2 py-0.5 text-[11px] font-medium text-slate-500 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-400"
        >
          <Minus size={11} />
          <span>No previous-period data available</span>
        </span>
      );
    }

    const delta = comparison.percentChange;
    const isPositive = delta > 0.05;
    const isNegative = delta < -0.05;
    const formattedPct = `${delta > 0 ? "+" : ""}${delta.toFixed(1)}%`;

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={cn(
            "inline-flex items-center gap-0.5 rounded-md border px-2 py-0.5 text-[11px] font-bold financial-value",
            isPositive
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/45 dark:text-emerald-300"
              : isNegative
              ? "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/45 dark:text-red-300"
              : "border-slate-200 bg-slate-100 text-slate-600 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300"
          )}
        >
          {isPositive ? (
            <ArrowUpRight size={12} />
          ) : isNegative ? (
            <ArrowDownRight size={12} />
          ) : (
            <Minus size={11} />
          )}
          <span>{formattedPct}</span>
        </span>

        <span className="text-[11px] text-slate-500 dark:text-slate-400 financial-value">
          {comparison.previousLabel}: {formatINR(comparison.previousSales)}
        </span>
      </div>
    );
  };

  return (
    <section className="stat-card-erp animate-dashboard-enter flex h-full flex-col overflow-hidden">
      {/* Header Row */}
      <div className="flex flex-col gap-2.5 border-b border-slate-200/80 px-5 py-3.5 dark:border-[#343A40] sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Sales Performance
            </h2>
            <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 financial-value dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
              {totalBills} paid {totalBills === 1 ? "bill" : "bills"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>

        {/* Period Filter Switcher */}
        <div
          className="flex w-fit shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50/80 p-1 dark:border-[#343A40] dark:bg-[#141619]"
          role="group"
          aria-label="Sales chart period"
        >
          {(["today", "week", "month"] as SalesPeriod[]).map((key) => {
            const active = period === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handlePeriodChange(key)}
                aria-pressed={active}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-150",
                  active
                    ? "bg-[#991B1B] text-white shadow-xs dark:bg-[#B91C1C]"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                )}
              >
                {PERIOD_LABELS[key]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Period Summary + Comparison Strip & Chart */}
      <div className="flex flex-1 flex-col justify-start gap-2.5 px-5 py-4">
        <div className="flex flex-wrap items-end justify-between gap-2.5">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {PERIOD_LABELS[period]} Revenue
            </p>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <p className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900 dark:text-white financial-value">
                {formatINR(totalSales)}
              </p>
              {renderComparisonBadge()}
            </div>
          </div>

          <div className="flex items-center gap-3.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm bg-[#991B1B] dark:bg-[#DC2626]"
                aria-hidden="true"
              />
              {period === "today" ? "Active window" : "Today"}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-sm bg-slate-500/75 dark:bg-slate-400/65"
                aria-hidden="true"
              />
              Prior
            </span>
          </div>
        </div>

        {hasData ? (
          <div className="relative w-full">
            {/* Hover Tooltip */}
            {hoveredBucket && hoveredIndex !== null && (
              <div
                className="pointer-events-none absolute top-0.5 z-20 -translate-x-1/2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-md transition-all duration-150 dark:border-[#343A40] dark:bg-[#1C2024]"
                style={{
                  left: `${Math.min(
                    85,
                    Math.max(
                      15,
                      ((PAD_LEFT +
                        ((hoveredIndex + 0.5) / buckets.length) * PLOT_W) /
                        CHART_W) *
                        100
                    )
                  )}%`,
                }}
              >
                <p className="font-semibold text-slate-800 dark:text-slate-100 whitespace-nowrap">
                  {hoveredBucket.fullLabel}
                </p>
                <div className="mt-0.5 flex items-center gap-2.5 whitespace-nowrap">
                  <span className="font-bold text-[#991B1B] dark:text-red-400 financial-value">
                    {formatINR(hoveredBucket.sales)}
                  </span>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 financial-value">
                    {hoveredBucket.billCount}{" "}
                    {hoveredBucket.billCount === 1 ? "bill" : "bills"}
                  </span>
                </div>
              </div>
            )}

            <svg
              key={period}
              viewBox={`0 0 ${CHART_W} ${CHART_H}`}
              className="h-auto w-full overflow-visible select-none sm:h-[166px]"
              role="img"
              aria-label={`${PERIOD_LABELS[period]} daily sales bar chart`}
            >
              {/* Horizontal Gridlines & Y-axis Labels */}
              {yTicks.map((tickVal) => {
                const y = PAD_TOP + PLOT_H - (tickVal / maxSales) * PLOT_H;
                return (
                  <g key={tickVal}>
                    <line
                      x1={PAD_LEFT}
                      y1={y}
                      x2={CHART_W - PAD_RIGHT}
                      y2={y}
                      stroke="currentColor"
                      strokeDasharray={tickVal === 0 ? undefined : "3 3"}
                      className={
                        tickVal === 0
                          ? "text-slate-300 dark:text-[#3F4750]"
                          : "text-slate-200/80 dark:text-[#2D333B]"
                      }
                      strokeWidth="1"
                    />
                    <text
                      x={PAD_LEFT - 7}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize="10"
                      className="fill-slate-400 dark:fill-slate-500 financial-value"
                    >
                      {formatCompactINR(tickVal)}
                    </text>
                  </g>
                );
              })}

              {/* Vertical Bars */}
              {buckets.map((bucket, idx) => {
                const slotW = PLOT_W / buckets.length;
                const barW =
                  period === "month"
                    ? Math.max(7, Math.min(12, slotW * 0.66))
                    : Math.max(22, Math.min(44, slotW * 0.52));
                const barX = PAD_LEFT + idx * slotW + (slotW - barW) / 2;

                const rawH = (bucket.sales / maxSales) * PLOT_H;
                const barH = bucket.sales > 0 ? Math.max(4, rawH) : 2;
                const barY = PAD_TOP + PLOT_H - barH;
                const isHovered = hoveredIndex === idx;

                const dayNum = idx + 1;
                const isMonthEdge = dayNum === 1 || dayNum === buckets.length;
                const nearToday =
                  period === "month" &&
                  !bucket.isCurrent &&
                  Math.abs(dayNum - todayDayNum) <= 1;
                const crowdedEndTick =
                  period === "month" &&
                  buckets.length >= 30 &&
                  dayNum === 30 &&
                  buckets.length === 31;

                const showTick =
                  period !== "month" ||
                  bucket.isCurrent ||
                  (!nearToday &&
                    !crowdedEndTick &&
                    (isMonthEdge || dayNum % 5 === 0));

                const barFillClass =
                  bucket.sales === 0
                    ? "fill-slate-200 dark:fill-[#2C3238]"
                    : bucket.isCurrent
                    ? isHovered
                      ? "fill-[#7A1216] dark:fill-[#EF4444]"
                      : "fill-[#991B1B] dark:fill-[#DC2626]"
                    : isHovered
                    ? "fill-slate-600 dark:fill-slate-300"
                    : "fill-slate-500/80 dark:fill-slate-400/75";

                return (
                  <g
                    key={bucket.id}
                    tabIndex={0}
                    role="button"
                    aria-label={`${bucket.fullLabel}: ${formatINR(
                      bucket.sales
                    )}, ${bucket.billCount} bills`}
                    onMouseEnter={() => setHoveredIndex(idx)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onFocus={() => setHoveredIndex(idx)}
                    onBlur={() => setHoveredIndex(null)}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      x={PAD_LEFT + idx * slotW}
                      y={PAD_TOP}
                      width={slotW}
                      height={PLOT_H + PAD_BOTTOM}
                      fill="transparent"
                    />

                    {isHovered && (
                      <rect
                        x={PAD_LEFT + idx * slotW + 2}
                        y={PAD_TOP}
                        width={Math.max(4, slotW - 4)}
                        height={PLOT_H}
                        rx={4}
                        className="fill-slate-100/90 dark:fill-white/[0.04]"
                      />
                    )}

                    {period !== "month" && bucket.sales > 0 && (
                      <text
                        x={barX + barW / 2}
                        y={Math.max(11, barY - 5)}
                        textAnchor="middle"
                        fontSize="10.5"
                        fontWeight="600"
                        className={cn(
                          "financial-value transition-colors duration-150",
                          bucket.isCurrent || isHovered
                            ? "fill-[#991B1B] dark:fill-red-400"
                            : "fill-slate-500 dark:fill-slate-400"
                        )}
                      >
                        {formatCompactINR(bucket.sales)}
                      </text>
                    )}

                    <rect
                      x={barX}
                      y={barY}
                      width={barW}
                      height={barH}
                      rx={period === "month" ? 2.5 : 5}
                      style={{
                        animationDelay: `${Math.min(idx * 16, 120)}ms`,
                      }}
                      className={cn(
                        "animate-chart-bar transition-colors duration-150",
                        barFillClass
                      )}
                    />

                    {showTick && (
                      <text
                        x={barX + barW / 2}
                        y={PAD_TOP + PLOT_H + 15}
                        textAnchor="middle"
                        fontSize={period === "month" ? "10" : "11"}
                        fontWeight={bucket.isCurrent ? "700" : "500"}
                        className={
                          bucket.isCurrent
                            ? "fill-[#991B1B] dark:fill-red-400"
                            : "fill-slate-500 dark:fill-slate-400"
                        }
                      >
                        {bucket.shortLabel}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        ) : (
          <div className="flex min-h-[164px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-5 text-center dark:border-[#343A40] dark:bg-[#141619]">
            <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-500">
              <BarChart3 size={18} />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              No paid sales recorded for {PERIOD_LABELS[period]}
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
              Completed bills from the POS counter chart automatically here.
            </p>
            <Link href="/" className="mt-3">
              <Button size="sm" variant="outline" className="h-8 gap-1.5 text-xs">
                <Plus size={13} />
                Create Bill
              </Button>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
