"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Utensils } from "lucide-react";

import type { CompletedBillRecord } from "@/features/billing/bill.types";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type TopItemsPeriod = "today" | "week" | "month" | "all";

interface RankedDish {
  key: string;
  name: string;
  category?: string;
  quantity: number;
  revenue: number;
  previousQuantity?: number;
}

interface TopSellingItemsCardProps {
  bills: CompletedBillRecord[];
  isClient: boolean;
}

function formatINR(value: number): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function TopSellingItemsCard({
  bills,
  isClient,
}: TopSellingItemsCardProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<TopItemsPeriod>("week");

  // Determine which historical periods actually exist in stored Paid bills
  const periodMeta = useMemo(() => {
    if (!isClient) {
      return {
        paidBills: [] as CompletedBillRecord[],
        availablePeriods: [] as { id: TopItemsPeriod; label: string }[],
        activePeriod: "today" as TopItemsPeriod,
      };
    }

    const paidBills = bills.filter((b) => b.status === "Paid");
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const dayOfMonth = now.getDate();

    const todayStart = new Date(year, month, dayOfMonth, 0, 0, 0, 0).getTime();
    const todayEnd = new Date(year, month, dayOfMonth, 23, 59, 59, 999).getTime();
    const sevenDaysStart = new Date(
      year,
      month,
      dayOfMonth - 6,
      0,
      0,
      0,
      0
    ).getTime();

    const todayCount = paidBills.filter((b) => {
      const t = new Date(b.createdAt).getTime();
      return !isNaN(t) && t >= todayStart && t <= todayEnd;
    }).length;

    const weekCount = paidBills.filter((b) => {
      const t = new Date(b.createdAt).getTime();
      return !isNaN(t) && t >= sevenDaysStart && t <= todayEnd;
    }).length;

    const monthCount = paidBills.filter((b) => {
      const d = new Date(b.createdAt);
      return (
        !isNaN(d.getTime()) &&
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth()
      );
    }).length;

    const hasHistoricalBeyondToday = paidBills.some((b) => {
      const t = new Date(b.createdAt).getTime();
      return !isNaN(t) && t < todayStart;
    });

    const availablePeriods: { id: TopItemsPeriod; label: string }[] = [];
    if (hasHistoricalBeyondToday) {
      if (todayCount > 0) availablePeriods.push({ id: "today", label: "Today" });
      if (weekCount > todayCount) {
        availablePeriods.push({ id: "week", label: "This Week" });
      }
      if (monthCount > todayCount && monthCount !== weekCount) {
        availablePeriods.push({ id: "month", label: "This Month" });
      }
      if (paidBills.length > weekCount || paidBills.length > todayCount) {
        availablePeriods.push({ id: "all", label: "All Time" });
      }
    }

    const validIds = availablePeriods.map((p) => p.id);
    const activePeriod =
      validIds.length === 0
        ? "all"
        : validIds.includes(selectedPeriod)
        ? selectedPeriod
        : validIds[0];

    return { paidBills, availablePeriods, activePeriod };
  }, [bills, isClient, selectedPeriod]);

  const topDishes = useMemo<RankedDish[]>(() => {
    if (!isClient) return [];

    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const dayOfMonth = now.getDate();

    const todayStart = new Date(year, month, dayOfMonth, 0, 0, 0, 0).getTime();
    const todayEnd = new Date(year, month, dayOfMonth, 23, 59, 59, 999).getTime();
    const sevenDaysStart = new Date(
      year,
      month,
      dayOfMonth - 6,
      0,
      0,
      0,
      0
    ).getTime();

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
    const prevMonthYear = month === 0 ? year - 1 : year;
    const prevMonthIndex = month === 0 ? 11 : month - 1;

    const filteredBills = periodMeta.paidBills.filter((b) => {
      const t = new Date(b.createdAt).getTime();
      if (isNaN(t)) return periodMeta.activePeriod === "all";

      if (periodMeta.activePeriod === "today") {
        return t >= todayStart && t <= todayEnd;
      }
      if (periodMeta.activePeriod === "week") {
        return t >= sevenDaysStart && t <= todayEnd;
      }
      if (periodMeta.activePeriod === "month") {
        const d = new Date(t);
        return d.getFullYear() === year && d.getMonth() === month;
      }
      return true;
    });

    // Previous-period baseline for reliable trend indicator (omitted on "all")
    const prevPeriodBills =
      periodMeta.activePeriod === "all"
        ? []
        : periodMeta.paidBills.filter((b) => {
            const t = new Date(b.createdAt).getTime();
            if (isNaN(t)) return false;

            if (periodMeta.activePeriod === "today") {
              return t >= yesterdayStart && t <= yesterdayEnd;
            }
            if (periodMeta.activePeriod === "week") {
              return t >= prevWeekStart && t <= prevWeekEnd;
            }
            const d = new Date(t);
            return (
              d.getFullYear() === prevMonthYear &&
              d.getMonth() === prevMonthIndex
            );
          });

    const prevCounts = new Map<string, number>();
    if (prevPeriodBills.length > 0) {
      prevPeriodBills.forEach((bill) => {
        bill.items.forEach((item) => {
          const name = (item.name || "Unnamed Item").trim();
          const key = name.toLowerCase();
          const qty = Number(item.quantity) || 0;
          if (qty <= 0) return;
          prevCounts.set(key, (prevCounts.get(key) || 0) + qty);
        });
      });
    }

    const counts = new Map<string, RankedDish>();

    filteredBills.forEach((bill) => {
      bill.items.forEach((item) => {
        const name = (item.name || "Unnamed Item").trim();
        const key = name.toLowerCase();
        const qty = Number(item.quantity) || 0;
        const price = Number(item.price) || 0;
        if (qty <= 0) return;

        const existing = counts.get(key);
        if (existing) {
          existing.quantity += qty;
          existing.revenue += price * qty;
          if (!existing.category && item.category) {
            existing.category = item.category;
          }
        } else {
          const prevQty = prevCounts.get(key);
          counts.set(key, {
            key,
            name,
            category: item.category,
            quantity: qty,
            revenue: price * qty,
            previousQuantity:
              prevQty !== undefined && prevQty > 0 ? prevQty : undefined,
          });
        }
      });
    });

    return Array.from(counts.values())
      .sort((a, b) => {
        if (b.quantity !== a.quantity) return b.quantity - a.quantity;
        return b.revenue - a.revenue;
      })
      .slice(0, 5);
  }, [periodMeta, isClient]);

  const maxQty = Math.max(1, ...topDishes.map((d) => d.quantity));

  return (
    <section className="stat-card-erp animate-dashboard-enter flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-2.5 border-b border-slate-200/80 px-5 py-3.5 dark:border-[#343A40] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Top Selling Items
            </h2>
            {topDishes.length > 0 && (
              <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10.5px] font-semibold text-slate-700 financial-value dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300">
                Top {topDishes.length}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Ranked dishes by quantity sold from settled bills
          </p>
        </div>

        {/* Conditional Period Pills (only when multi-period historical data exists) */}
        {periodMeta.availablePeriods.length > 1 ? (
          <div
            className="flex w-fit shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50/80 p-1 dark:border-[#343A40] dark:bg-[#141619]"
            role="group"
            aria-label="Top selling items period"
          >
            {periodMeta.availablePeriods.map((p) => {
              const active = periodMeta.activePeriod === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPeriod(p.id)}
                  aria-pressed={active}
                  className={cn(
                    "cursor-pointer rounded-lg px-2 py-1 text-[11px] font-semibold transition-all duration-150",
                    active
                      ? "bg-[#991B1B] text-white shadow-xs dark:bg-[#B91C1C]"
                      : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        ) : (
          <Link href="/menu">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs font-semibold"
            >
              View Menu
              <ArrowRight size={13} />
            </Button>
          </Link>
        )}
      </div>

      {/* Ranked Dish List */}
      <div className="flex flex-1 flex-col justify-start px-4 py-4 sm:px-5">
        {topDishes.length > 0 ? (
          <div className="space-y-2">
            {topDishes.map((dish, idx) => {
              const widthPercent = Math.max(8, (dish.quantity / maxQty) * 100);
              const isLeader = idx === 0;
              const qtyDelta =
                dish.previousQuantity !== undefined
                  ? dish.quantity - dish.previousQuantity
                  : null;

              return (
                <div
                  key={dish.key}
                  className={cn(
                    "rounded-lg border px-2.5 py-2 transition-colors duration-150 sm:px-3",
                    isLeader
                      ? "border-[#991B1B]/25 bg-red-50/45 hover:border-[#991B1B]/40 hover:bg-red-50/75 dark:border-red-900/50 dark:bg-red-950/20 dark:hover:border-red-800/70 dark:hover:bg-red-950/30"
                      : "border-slate-200/80 bg-slate-50/55 hover:border-slate-300 hover:bg-slate-50 dark:border-[#343A40] dark:bg-[#252A30]/55 dark:hover:border-slate-600 dark:hover:bg-[#252A30]"
                  )}
                >
                  <div className="flex items-center justify-between gap-2 sm:gap-2.5">
                    <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold financial-value",
                          isLeader
                            ? "bg-[#991B1B] text-white shadow-2xs dark:bg-[#B91C1C]"
                            : "border border-slate-200 bg-white text-slate-700 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300"
                        )}
                      >
                        {idx + 1}
                      </span>

                      <div className="flex min-w-0 flex-1 items-center gap-1.5">
                        <p
                          className="truncate text-xs font-semibold text-slate-900 dark:text-white sm:text-[13px]"
                          title={dish.name}
                        >
                          {dish.name}
                        </p>
                        {dish.category && (
                          <span className="inline-flex h-5 max-w-[74px] shrink-0 items-center truncate rounded-md border border-slate-200/80 bg-white px-1.5 text-[10px] font-medium leading-none text-slate-600 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300 sm:max-w-none">
                            {dish.category}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5 text-right financial-value sm:gap-2">
                      {qtyDelta !== null && qtyDelta !== 0 && (
                        <span
                          title={`${dish.quantity} sold vs ${dish.previousQuantity} in prior period`}
                          className={cn(
                            "hidden h-5 items-center gap-0.5 rounded-md border px-1 text-[10px] font-semibold sm:inline-flex",
                            qtyDelta > 0
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/45 dark:text-emerald-300"
                              : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/45 dark:text-rose-300"
                          )}
                        >
                          {qtyDelta > 0 ? (
                            <ArrowUpRight size={10} />
                          ) : (
                            <ArrowDownRight size={10} />
                          )}
                          <span>
                            {qtyDelta > 0 ? `+${qtyDelta}` : qtyDelta}
                          </span>
                        </span>
                      )}
                      <span className="inline-flex h-5 min-w-[48px] items-center justify-center rounded-md border border-slate-200 bg-white px-1.5 text-[11px] font-semibold leading-none text-slate-700 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200 sm:min-w-[54px]">
                        {dish.quantity} sold
                      </span>
                      <span className="min-w-[60px] text-xs font-bold text-slate-900 dark:text-white sm:min-w-[68px] sm:text-[13px]">
                        {formatINR(dish.revenue)}
                      </span>
                    </div>
                  </div>

                  {/* Proportional Horizontal Quantity Bar */}
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#343A40]">
                    <div
                      className={cn(
                        "animate-bar-fill h-full rounded-full transition-all duration-200",
                        isLeader
                          ? "bg-[#991B1B] dark:bg-[#DC2626]"
                          : "bg-slate-500/80 dark:bg-slate-400/75"
                      )}
                      style={{
                        width: `${widthPercent}%`,
                        animationDelay: `${idx * 30}ms`,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex min-h-[212px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center dark:border-[#343A40] dark:bg-[#141619]">
            <div className="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-500">
              <Utensils size={20} />
            </div>
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              No menu sales recorded yet
            </p>
            <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
              Top selling dishes rank automatically as counter orders are settled.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
