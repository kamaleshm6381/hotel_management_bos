"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar, Clock, History, Layers, RotateCcw } from "lucide-react";
import type { InventoryItem } from "@/features/inventory/inventory.types";
import { useInventoryStore } from "@/stores/inventory.store";
import { StatusBadge } from "@/components/common/status-badge";
import { ErpTable } from "@/components/common/data-table";
import { cn } from "@/lib/utils";

interface StockHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ingredient: InventoryItem | null;
}

const emptySubscribe = () => () => {};

function formatStockNumber(value: number): string {
  return Number.isInteger(value)
    ? value.toString()
    : Number(value.toFixed(2)).toString();
}

export function StockHistoryModal({
  open,
  onOpenChange,
  ingredient,
}: StockHistoryModalProps) {
  const history = useInventoryStore((state) => state.history);
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [dateFilter, setDateFilter] = useState<string>("all");
  const [particularDate, setParticularDate] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const ingredientMovements = useMemo(() => {
    if (!ingredient) return [];

    const now = isClient ? new Date() : null;
    const todayStart = now
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      : 0;
    const yesterdayStart = todayStart ? todayStart - 24 * 60 * 60 * 1000 : 0;
    const yesterdayEnd = todayStart ? todayStart - 1 : 0;
    const sevenDaysAgo = todayStart ? todayStart - 6 * 24 * 60 * 60 * 1000 : 0;
    const thirtyDaysAgo = todayStart
      ? todayStart - 29 * 24 * 60 * 60 * 1000
      : 0;

    return history
      .filter((h) => {
        if (h.ingredientId !== ingredient.id) return false;

        if (dateFilter !== "all") {
          const recTime = new Date(h.createdAt).getTime();
          if (isNaN(recTime)) return true;

          if (dateFilter === "today") {
            if (
              recTime < todayStart ||
              recTime > todayStart + 24 * 60 * 60 * 1000 - 1
            ) {
              return false;
            }
          } else if (dateFilter === "yesterday") {
            if (recTime < yesterdayStart || recTime > yesterdayEnd) {
              return false;
            }
          } else if (dateFilter === "last7days") {
            if (recTime < sevenDaysAgo) {
              return false;
            }
          } else if (dateFilter === "last30days") {
            if (recTime < thirtyDaysAgo) {
              return false;
            }
          } else if (dateFilter === "particular") {
            if (particularDate) {
              const [y, m, d] = particularDate.split("-").map(Number);
              const start = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
              const end = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
              if (recTime < start || recTime > end) return false;
            }
          } else if (dateFilter === "custom") {
            if (startDate) {
              const [sy, sm, sd] = startDate.split("-").map(Number);
              const startRange = new Date(
                sy,
                sm - 1,
                sd,
                0,
                0,
                0,
                0
              ).getTime();
              if (recTime < startRange) return false;
            }
            if (endDate) {
              const [ey, em, ed] = endDate.split("-").map(Number);
              const endRange = new Date(
                ey,
                em - 1,
                ed,
                23,
                59,
                59,
                999
              ).getTime();
              if (recTime > endRange) return false;
            }
          }
        }

        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [
    history,
    ingredient,
    dateFilter,
    particularDate,
    startDate,
    endDate,
    isClient,
  ]);

  const movementSummary = useMemo(() => {
    let stockInTotal = 0;
    let stockOutTotal = 0;

    for (const rec of ingredientMovements) {
      if (rec.movementType === "Stock In") {
        stockInTotal += rec.quantityChanged;
      } else {
        stockOutTotal += rec.quantityChanged;
      }
    }

    return {
      totalCount: ingredientMovements.length,
      stockInTotal,
      stockOutTotal,
    };
  }, [ingredientMovements]);

  if (!ingredient) return null;

  const isFiltered =
    dateFilter !== "all" ||
    particularDate !== "" ||
    startDate !== "" ||
    endDate !== "";

  const handleClearFilters = () => {
    setDateFilter("all");
    setParticularDate("");
    setStartDate("");
    setEndDate("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(440px,85dvh)] w-[780px] max-w-[calc(100vw-2rem)] sm:max-w-[min(780px,calc(100vw-2rem))] flex-col gap-0 overflow-hidden p-0">
        {/* A. Fixed Modal Header */}
        <DialogHeader className="shrink-0 border-b border-slate-200/80 px-5 pt-4 pb-3 pr-11 dark:border-[#343A40]">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              <History size={18} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <DialogTitle className="truncate text-base font-bold text-slate-900 dark:text-white">
                  Stock Movement History: {ingredient.name}
                </DialogTitle>
                <StatusBadge status={ingredient.status} size="xs" />
              </div>
              <DialogDescription className="mt-0.5 truncate text-xs text-slate-500 financial-value dark:text-slate-400">
                Current Stock:{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {ingredient.currentStock} {ingredient.unit}
                </span>{" "}
                · Min Threshold: {ingredient.minStockLevel} {ingredient.unit} ·
                Category: {ingredient.category}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* B. Fixed Filter and Summary Section */}
        <div className="shrink-0 border-b border-slate-200/80 bg-slate-50/75 px-5 py-2.5 text-xs dark:border-[#343A40] dark:bg-[#141619]/90">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
              <Calendar
                size={14}
                className="shrink-0 text-[#A11D20] dark:text-red-400"
              />
              <span>Date Range:</span>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="h-8 w-40 bg-white text-xs focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#1E2226]">
                  <SelectValue placeholder="All Dates" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Movements</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="yesterday">Yesterday</SelectItem>
                  <SelectItem value="last7days">Last 7 Days</SelectItem>
                  <SelectItem value="last30days">Last 30 Days</SelectItem>
                  <SelectItem value="particular">
                    Particular Date (Single)
                  </SelectItem>
                  <SelectItem value="custom">Custom Date Range</SelectItem>
                </SelectContent>
              </Select>

              {dateFilter === "particular" && (
                <Input
                  type="date"
                  value={particularDate}
                  onChange={(e) => setParticularDate(e.target.value)}
                  aria-label="Select particular date"
                  className="h-8 w-36 bg-white text-xs dark:bg-[#1E2226]"
                />
              )}

              {dateFilter === "custom" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <Input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    aria-label="Start date"
                    className="h-8 w-33 bg-white text-xs dark:bg-[#1E2226]"
                  />
                  <span className="text-slate-400">to</span>
                  <Input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    aria-label="End date"
                    className="h-8 w-33 bg-white text-xs dark:bg-[#1E2226]"
                  />
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5 financial-value">
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                Stock In: +{formatStockNumber(movementSummary.stockInTotal)}{" "}
                {ingredient.unit}
              </span>
              <span className="text-slate-300 dark:text-slate-600">•</span>
              <span className="font-semibold text-red-600 dark:text-red-400">
                Stock Out: -{formatStockNumber(movementSummary.stockOutTotal)}{" "}
                {ingredient.unit}
              </span>

              {isFiltered && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  className="h-7 gap-1 px-2 text-xs font-semibold text-[#A11D20] hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <RotateCcw size={11} />
                  Reset
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* C. Flexible Table Scroll Area */}
        <div className="min-h-0 flex-1 overflow-hidden px-5 py-3.5">
          {ingredientMovements.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 text-center text-slate-500 dark:border-[#343A40] dark:text-slate-400">
              <Layers
                size={28}
                className="mb-2 text-slate-300 dark:text-slate-600"
              />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                No stock movements found
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                {isFiltered
                  ? "Try adjusting or clearing your date filters."
                  : "Movements made via Add Stock or Reduce Stock will be logged here."}
              </p>
            </div>
          ) : (
            <div className="data-table-container flex h-full min-h-0 flex-col overflow-hidden">
              <div className="erp-scroll min-h-0 flex-1 overflow-auto">
                <ErpTable className="[&_th]:px-3.5 [&_th]:py-2.5 [&_td]:px-3.5 [&_td]:py-2.5">
                  <thead className="sticky top-0 z-10">
                    <tr>
                      <th>Date &amp; Time</th>
                      <th>Movement &amp; Reason</th>
                      <th className="text-right">Quantity</th>
                      <th className="text-right">Previous → New Stock</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ingredientMovements.map((record) => {
                      const isStockIn = record.movementType === "Stock In";
                      return (
                        <tr
                          key={record.id}
                          className="even:bg-slate-50/40 dark:even:bg-white/[0.015]"
                        >
                          <td className="align-top text-xs text-slate-600 dark:text-slate-300">
                            <div className="flex items-center gap-1.5 whitespace-nowrap font-medium financial-value">
                              <Clock
                                size={12}
                                className="shrink-0 text-slate-400"
                              />
                              <span>{record.date}</span>
                            </div>
                            {record.notes && (
                              <p
                                title={record.notes}
                                className="mt-1 max-w-[260px] truncate text-[11px] text-slate-500 dark:text-slate-400"
                              >
                                {record.notes}
                              </p>
                            )}
                          </td>

                          <td className="align-top">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <StatusBadge
                                status={record.movementType}
                                size="xs"
                              />
                              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                                {record.reason}
                              </span>
                            </div>
                          </td>

                          <td className="align-top text-right font-bold whitespace-nowrap financial-value">
                            <span
                              className={cn(
                                isStockIn
                                  ? "text-emerald-700 dark:text-emerald-400"
                                  : "text-red-600 dark:text-red-400"
                              )}
                            >
                              {isStockIn ? "+" : "-"}
                              {record.quantityChanged} {record.unit}
                            </span>
                          </td>

                          <td className="align-top text-right whitespace-nowrap text-xs text-slate-600 dark:text-slate-300 financial-value">
                            <span>{record.previousStock}</span>
                            <span className="mx-1.5 text-slate-400">→</span>
                            <span className="font-bold text-slate-900 dark:text-white">
                              {record.newStock} {record.unit}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </ErpTable>
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
