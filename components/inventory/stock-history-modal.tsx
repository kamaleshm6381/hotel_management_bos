"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  Clock,
  History,
  Layers,
  RotateCcw,
} from "lucide-react";
import type { InventoryItem } from "@/features/inventory/inventory.types";
import { useInventoryStore } from "@/stores/inventory.store";

interface StockHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ingredient: InventoryItem | null;
}

export function StockHistoryModal({
  open,
  onOpenChange,
  ingredient,
}: StockHistoryModalProps) {
  const history = useInventoryStore((state) => state.history);

  const [dateFilter, setDateFilter] = useState<string>("all");
  const [particularDate, setParticularDate] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date());
  }, []);

  const ingredientMovements = useMemo(() => {
    if (!ingredient) return [];

    const now = currentDate;
    const todayStart = now
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      : 0;
    const yesterdayStart = todayStart ? todayStart - 24 * 60 * 60 * 1000 : 0;
    const yesterdayEnd = todayStart ? todayStart - 1 : 0;
    const sevenDaysAgo = todayStart ? todayStart - 6 * 24 * 60 * 60 * 1000 : 0;
    const thirtyDaysAgo = todayStart ? todayStart - 29 * 24 * 60 * 60 * 1000 : 0;

    return history
      .filter((h) => {
        if (h.ingredientId !== ingredient.id) return false;

        // Date filter
        if (dateFilter !== "all") {
          const recTime = new Date(h.createdAt).getTime();
          if (isNaN(recTime)) return true;

          if (dateFilter === "today") {
            if (recTime < todayStart || recTime > todayStart + 24 * 60 * 60 * 1000 - 1) {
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
              const startRange = new Date(sy, sm - 1, sd, 0, 0, 0, 0).getTime();
              if (recTime < startRange) return false;
            }
            if (endDate) {
              const [ey, em, ed] = endDate.split("-").map(Number);
              const endRange = new Date(ey, em - 1, ed, 23, 59, 59, 999).getTime();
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
  }, [history, ingredient, dateFilter, particularDate, startDate, endDate, currentDate]);

  if (!ingredient) return null;

  const isFiltered =
    dateFilter !== "all" || particularDate !== "" || startDate !== "" || endDate !== "";

  const handleClearFilters = () => {
    setDateFilter("all");
    setParticularDate("");
    setStartDate("");
    setEndDate("");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] flex flex-col">
        <DialogHeader className="shrink-0">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-[#FF7A00]">
              <History size={18} />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-white">
                Stock Movement History: {ingredient.name}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400">
                Current Stock:{" "}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {ingredient.currentStock} {ingredient.unit}
                </span>{" "}
                | Category: {ingredient.category}
              </DialogDescription>
            </div>
          </div>

          {/* Quick Date Range Filter */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-orange-100 bg-orange-50/40 p-2 text-xs">
            <div className="flex items-center gap-1.5 font-semibold text-gray-700">
              <Calendar size={13} className="text-[#FF7A00]" />
              <span>Date Range:</span>
              <Select value={dateFilter} onValueChange={setDateFilter}>
                <SelectTrigger className="h-7 w-44 bg-white text-xs border-orange-200">
                  <SelectValue placeholder="All Dates" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Movements</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="yesterday">Yesterday</SelectItem>
                  <SelectItem value="last7days">Last 7 Days</SelectItem>
                  <SelectItem value="last30days">Last 30 Days</SelectItem>
                  <SelectItem value="particular">Particular Date (Single)</SelectItem>
                  <SelectItem value="custom">Custom Date Range</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {isFiltered && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-7 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 font-medium gap-1"
              >
                <RotateCcw size={11} />
                Reset Date
              </Button>
            )}
          </div>

          {/* Particular Date Input */}
          {dateFilter === "particular" && (
            <div className="mt-2 flex items-center gap-2 rounded-md border border-orange-200 bg-white p-2 text-xs animate-in fade-in duration-150">
              <span className="font-semibold text-gray-700">Specific Date:</span>
              <Input
                type="date"
                value={particularDate}
                onChange={(e) => setParticularDate(e.target.value)}
                className="h-7 w-40 border-gray-200 text-xs focus-visible:ring-[#FF7A00]"
              />
              {particularDate && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setParticularDate("")}
                  className="h-7 px-2 text-xs text-red-600"
                >
                  Clear
                </Button>
              )}
            </div>
          )}

          {/* Custom Date Range Inputs */}
          {dateFilter === "custom" && (
            <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-orange-200 bg-white p-2 text-xs animate-in fade-in duration-150">
              <span className="font-semibold text-gray-700">From:</span>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="h-7 w-36 border-gray-200 text-xs focus-visible:ring-[#FF7A00]"
              />
              <span className="font-semibold text-gray-700">To:</span>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-7 w-36 border-gray-200 text-xs focus-visible:ring-[#FF7A00]"
              />
              {(startDate || endDate) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setStartDate("");
                    setEndDate("");
                  }}
                  className="h-7 px-2 text-xs text-red-600"
                >
                  Clear
                </Button>
              )}
            </div>
          )}
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-1">
          {ingredientMovements.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-slate-500">
              <Layers size={32} className="text-slate-300 mb-2" />
              <p className="text-sm font-semibold">No stock movements found</p>
              <p className="text-xs text-slate-400">
                {isFiltered
                  ? "Try adjusting or clearing your date filters."
                  : "Movements made via Add Stock or Reduce Stock will be logged here."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-y border-slate-100 bg-slate-50 text-slate-600 font-semibold sticky top-0">
                  <tr>
                    <th className="py-2.5 px-3">Date & Time</th>
                    <th className="py-2.5 px-3">Movement</th>
                    <th className="py-2.5 px-3 text-right">Quantity</th>
                    <th className="py-2.5 px-3 text-center">Stock Change</th>
                    <th className="py-2.5 px-3">Reason</th>
                    <th className="py-2.5 px-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {ingredientMovements.map((record) => {
                    const isStockIn = record.movementType === "Stock In";
                    return (
                      <tr
                        key={record.id}
                        className="hover:bg-orange-50/30 transition-colors"
                      >
                        <td className="py-2.5 px-3 whitespace-nowrap text-slate-500 flex items-center gap-1.5">
                          <Clock size={12} className="text-slate-400 shrink-0" />
                          <span>{record.date}</span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          {isStockIn ? (
                            <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-300 font-medium text-[11px] flex w-fit items-center gap-1">
                              <ArrowUpRight size={12} />
                              Stock In
                            </Badge>
                          ) : (
                            <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100 border-rose-300 font-medium text-[11px] flex w-fit items-center gap-1">
                              <ArrowDownRight size={12} />
                              Stock Out
                            </Badge>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold whitespace-nowrap">
                          <span
                            className={
                              isStockIn ? "text-emerald-700" : "text-rose-700"
                            }
                          >
                            {isStockIn ? "+" : "-"}
                            {record.quantityChanged} {record.unit}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center whitespace-nowrap text-slate-600 font-medium">
                          {record.previousStock} →{" "}
                          <span className="font-bold text-slate-900">
                            {record.newStock}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                            {record.reason}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-500 max-w-[150px] truncate">
                          {record.notes || "-"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
