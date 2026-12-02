"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, ExternalLink, Search, X, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import { exportRowsToCsv } from "@/features/reports/report-export";

export function LowStockReportView() {
  const { isClient, ingredients } = useReportDataSources();
  const [searchTerm, setSearchTerm] = useState("");
  const [severityFilter, setSeverityFilter] = useState<
    "ALL" | "Low Stock" | "Out of Stock"
  >("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const attentionItems = useMemo(() => {
    if (!isClient) return [];
    const q = searchTerm.trim().toLowerCase();
    return ingredients
      .filter(
        (i) => i.status === "Low Stock" || i.status === "Out of Stock"
      )
      .filter((i) => {
        if (
          q &&
          !i.name.toLowerCase().includes(q) &&
          !i.category.toLowerCase().includes(q)
        ) {
          return false;
        }
        if (severityFilter !== "ALL" && i.status !== severityFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.status !== b.status) {
          return a.status === "Out of Stock" ? -1 : 1;
        }
        return a.currentStock - b.currentStock;
      });
  }, [ingredients, searchTerm, severityFilter, isClient]);

  const outCount = useMemo(
    () => attentionItems.filter((i) => i.status === "Out of Stock").length,
    [attentionItems]
  );
  const lowCount = useMemo(
    () => attentionItems.filter((i) => i.status === "Low Stock").length,
    [attentionItems]
  );

  const totalPages = Math.max(1, Math.ceil(attentionItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = attentionItems.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleExportCsv = () => {
    const headers = [
      "Ingredient Name",
      "Category",
      "Current Quantity",
      "Minimum Threshold",
      "Unit",
      "Stock Status",
    ];
    const rows = attentionItems.map((i) => [
      i.name,
      i.category,
      i.currentStock,
      i.minStockLevel,
      i.unit,
      i.status,
    ]);
    if (exportRowsToCsv("low-stock-report", headers, rows)) {
      toast.success("Low stock report CSV exported");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Low Stock Reports"
        description="Prioritized list of kitchen ingredients currently at or below minimum stock thresholds."
        icon={<AlertTriangle size={19} />}
        breadcrumbLabel="Low Stock Reports"
        onExportCsv={handleExportCsv}
        exportDisabled={attentionItems.length === 0}
      />

      <ReportFilterBar
        hasActiveFilters={searchTerm !== "" || severityFilter !== "ALL"}
        onResetFilters={() => {
          setSearchTerm("");
          setSeverityFilter("ALL");
          setPage(1);
        }}
        summaryText={`${attentionItems.length} ingredients requiring replenishment`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="group relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />
            <Input
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search low-stock ingredient..."
              aria-label="Search low stock ingredients"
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

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {(["ALL", "Out of Stock", "Low Stock"] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setSeverityFilter(status);
                  setPage(1);
                }}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  severityFilter === status
                    ? "border-[#A11D20] bg-[#A11D20] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200"
                }`}
              >
                {status === "ALL" ? "All Alerts" : status}
              </button>
            ))}

            <Button asChild variant="outline" size="sm" className="h-8 gap-1 text-xs">
              <Link href="/inventory">
                <span>Restock in Inventory</span>
                <ExternalLink size={12} />
              </Link>
            </Button>
          </div>
        </div>
      </ReportFilterBar>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <StatCard
          title="Out of Stock (Urgent)"
          value={outCount}
          subtitle="Zero inventory remaining — restock immediately"
          icon={XCircle}
          tone="danger"
        />
        <StatCard
          title="Low Stock Warnings"
          value={lowCount}
          subtitle="At or below minimum threshold level"
          icon={AlertTriangle}
          tone="warning"
        />
      </div>

      <DataTableContainer>
        <TableScrollWrapper>
          <ErpTable className="min-w-[740px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
            <thead>
              <tr>
                <th>Ingredient Name</th>
                <th className="text-right">Current Quantity</th>
                <th className="text-right">Minimum Threshold</th>
                <th className="text-center">Unit</th>
                <th>Stock Status</th>
                <th>Warning Indicator</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length > 0 ? (
                paginated.map((item) => {
                  const isOut = item.status === "Out of Stock";
                  const deficit = Math.max(
                    0,
                    Number((item.minStockLevel - item.currentStock).toFixed(2))
                  );
                  return (
                    <tr
                      key={item.id}
                      className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                    >
                      <td className="font-semibold text-slate-900 dark:text-white">
                        {item.name}
                        <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400">
                          {item.category}
                        </span>
                      </td>
                      <td
                        className={`text-right font-bold financial-value ${
                          isOut
                            ? "text-red-600 dark:text-red-400"
                            : "text-amber-700 dark:text-amber-300"
                        }`}
                      >
                        {item.currentStock}
                      </td>
                      <td className="text-right font-medium text-slate-600 financial-value dark:text-slate-300">
                        {item.minStockLevel}
                      </td>
                      <td className="text-center">
                        <span className="inline-flex rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-[#252A30] dark:text-slate-300">
                          {item.unit}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="text-xs font-medium">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1.5 text-red-600 dark:text-red-400">
                            <XCircle size={14} />
                            Out of stock ({item.minStockLevel} {item.unit}{" "}
                            below min)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300">
                            <AlertTriangle size={14} />
                            {deficit > 0
                              ? `${deficit} ${item.unit} below threshold`
                              : "At minimum threshold"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <TableEmptyState
                  colSpan={6}
                  title="All inventory items are well-stocked"
                  description="No ingredients are currently Low Stock or Out of Stock."
                />
              )}
            </tbody>
          </ErpTable>
        </TableScrollWrapper>

        {attentionItems.length > 0 && (
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={attentionItems.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemLabel="low-stock items"
          />
        )}
      </DataTableContainer>
    </div>
  );
}
