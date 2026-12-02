"use client";

import { useMemo, useState } from "react";
import { ArrowDownRight, ArrowLeftRight, ArrowUpRight, Search, X } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import {
  DataTableContainer,
  ErpTable,
  TableEmptyState,
  TablePagination,
  TableScrollWrapper,
} from "@/components/common/data-table";
import {
  ReportFilterBar,
  ReportPageHeader,
  useReportDataSources,
} from "@/components/reports/report-shell";
import {
  resolveDateRangeBounds,
  type ReportDateRangeFilter,
} from "@/features/reports/report-filters";
import { filterStockMovementsByBounds } from "@/features/reports/report-aggregations";
import { exportRowsToCsv } from "@/features/reports/report-export";
import { cn } from "@/lib/utils";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "last30days",
  startDate: "",
  endDate: "",
};

export function StockMovementReportView() {
  const { isClient, history } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);
  const [searchTerm, setSearchTerm] = useState("");
  const [typeFilter, setTypeFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const filteredMovements = useMemo(() => {
    if (!isClient) return [];
    const scoped = filterStockMovementsByBounds(history, bounds);
    const q = searchTerm.trim().toLowerCase();
    return scoped
      .filter((rec) => {
        if (
          q &&
          !rec.ingredientName.toLowerCase().includes(q) &&
          !rec.reason.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (typeFilter !== "ALL" && rec.movementType !== typeFilter) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [history, bounds, searchTerm, typeFilter, isClient]);

  const metrics = useMemo(() => {
    let stockInCount = 0;
    let stockOutCount = 0;
    for (const rec of filteredMovements) {
      if (rec.movementType === "Stock In") stockInCount += 1;
      else stockOutCount += 1;
    }
    return {
      total: filteredMovements.length,
      stockInCount,
      stockOutCount,
    };
  }, [filteredMovements]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredMovements.length / pageSize)
  );
  const safePage = Math.min(page, totalPages);
  const paginated = filteredMovements.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleReset = () => {
    setDateRange(DEFAULT_RANGE);
    setSearchTerm("");
    setTypeFilter("ALL");
    setPage(1);
  };

  const handleExportCsv = () => {
    const headers = [
      "Ingredient",
      "Movement Type",
      "Reason",
      "Quantity",
      "Unit",
      "Previous Stock",
      "New Stock",
      "Date & Time",
    ];
    const rows = filteredMovements.map((rec) => [
      rec.ingredientName,
      rec.movementType,
      rec.reason,
      rec.quantityChanged,
      rec.unit,
      rec.previousStock,
      rec.newStock,
      rec.date,
    ]);
    if (exportRowsToCsv("stock-movement-report", headers, rows)) {
      toast.success("Stock movement report CSV exported");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Stock Movement Reports"
        description="Audit Stock In additions, kitchen deductions, reasons, and before/after stock levels."
        icon={<ArrowLeftRight size={19} />}
        breadcrumbLabel="Stock Movement Reports"
        onExportCsv={handleExportCsv}
        exportDisabled={filteredMovements.length === 0}
      />

      <ReportFilterBar
        dateRange={dateRange}
        onDateRangeChange={(next) => {
          setDateRange(next);
          setPage(1);
        }}
        hasActiveFilters={
          dateRange.preset !== "last30days" ||
          searchTerm !== "" ||
          typeFilter !== "ALL"
        }
        onResetFilters={handleReset}
        summaryText={`${filteredMovements.length} movement entries (${bounds.label || "All Time"})`}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="group relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />
            <Input
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search ingredient or reason..."
              aria-label="Search stock movements"
              className="h-10 bg-white pl-9 pr-9 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#141619]"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchTerm("");
                  setPage(1);
                }}
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Select
            value={typeFilter}
            onValueChange={(val) => {
              setTypeFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by movement type"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue placeholder="All Movement Types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Movement Types</SelectItem>
              <SelectItem value="Stock In">Stock In</SelectItem>
              <SelectItem value="Stock Out">Stock Out</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </ReportFilterBar>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard
          title="Total Movements"
          value={metrics.total}
          subtitle="Entries matching selected period"
          icon={ArrowLeftRight}
          tone="neutral"
        />
        <StatCard
          title="Stock In Entries"
          value={metrics.stockInCount}
          subtitle="Restocks & purchases logged"
          icon={ArrowUpRight}
          tone="success"
        />
        <StatCard
          title="Stock Out Entries"
          value={metrics.stockOutCount}
          subtitle="Kitchen usage & reductions"
          icon={ArrowDownRight}
          tone="danger"
        />
      </div>

      <DataTableContainer>
        <TableScrollWrapper>
          <ErpTable className="min-w-[820px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Movement Type</th>
                <th>Reason</th>
                <th className="text-right">Quantity</th>
                <th className="text-right">Previous Stock</th>
                <th className="text-right">New Stock</th>
                <th>Date &amp; Time</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length > 0 ? (
                paginated.map((rec) => {
                  const isIn = rec.movementType === "Stock In";
                  return (
                    <tr
                      key={rec.id}
                      className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                    >
                      <td className="font-semibold text-slate-900 dark:text-white">
                        {rec.ingredientName}
                      </td>
                      <td>
                        <StatusBadge status={rec.movementType} />
                      </td>
                      <td className="text-xs text-slate-600 dark:text-slate-300">
                        {rec.reason}
                      </td>
                      <td
                        className={cn(
                          "text-right font-bold financial-value",
                          isIn
                            ? "text-emerald-700 dark:text-emerald-400"
                            : "text-red-600 dark:text-red-400"
                        )}
                      >
                        {isIn ? "+" : "-"}
                        {rec.quantityChanged} {rec.unit}
                      </td>
                      <td className="text-right text-slate-600 financial-value dark:text-slate-300">
                        {rec.previousStock} {rec.unit}
                      </td>
                      <td className="text-right font-semibold text-slate-900 financial-value dark:text-white">
                        {rec.newStock} {rec.unit}
                      </td>
                      <td className="text-xs text-slate-500 financial-value dark:text-slate-400">
                        {rec.date}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <TableEmptyState
                  colSpan={7}
                  title="No stock movement records found"
                  description="Try adjusting your date preset or movement type filter."
                />
              )}
            </tbody>
          </ErpTable>
        </TableScrollWrapper>

        {filteredMovements.length > 0 && (
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredMovements.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemLabel="movements"
          />
        )}
      </DataTableContainer>
    </div>
  );
}
