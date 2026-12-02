"use client";

import { useMemo, useState } from "react";
import { IndianRupee, Search, Tags, UtensilsCrossed, X } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/common/stat-card";
import {
  DataTableContainer,
  ErpTable,
  TableEmptyState,
  TableScrollWrapper,
  TableSortHeader,
} from "@/components/common/data-table";
import {
  ReportFilterBar,
  ReportPageHeader,
  useReportDataSources,
} from "@/components/reports/report-shell";
import { ReportShareListCard } from "@/components/reports/report-charts";
import {
  resolveDateRangeBounds,
  type ReportDateRangeFilter,
} from "@/features/reports/report-filters";
import {
  computeCategorySalesRows,
  filterBillsByDateBounds,
} from "@/features/reports/report-aggregations";
import { exportRowsToCsv } from "@/features/reports/report-export";
import { formatINR } from "@/features/billing/bill-formatters";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "last30days",
  startDate: "",
  endDate: "",
};

type CatSortKey = "category" | "itemsSold" | "totalSales" | "sharePercent";

export function CategorySalesReportView() {
  const { isClient, bills, menuItems } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortField, setSortField] = useState<CatSortKey>("totalSales");
  const [sortAsc, setSortAsc] = useState(false);

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const rows = useMemo(() => {
    if (!isClient) return [];
    const scoped = filterBillsByDateBounds(bills, bounds);
    return computeCategorySalesRows(scoped, menuItems);
  }, [bills, menuItems, bounds, isClient]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = q
      ? rows.filter((r) => r.category.toLowerCase().includes(q))
      : rows;
    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === "category") cmp = a.category.localeCompare(b.category);
      else if (sortField === "itemsSold") cmp = a.itemsSold - b.itemsSold;
      else if (sortField === "sharePercent")
        cmp = a.sharePercent - b.sharePercent;
      else cmp = a.totalSales - b.totalSales;
      return sortAsc ? cmp : -cmp;
    });
  }, [rows, searchTerm, sortField, sortAsc]);

  const totalSales = useMemo(
    () => filtered.reduce((s, r) => s + r.totalSales, 0),
    [filtered]
  );
  const totalItemsSold = useMemo(
    () => filtered.reduce((s, r) => s + r.itemsSold, 0),
    [filtered]
  );

  const handleSort = (field: CatSortKey) => {
    if (sortField === field) setSortAsc((p) => !p);
    else {
      setSortField(field);
      setSortAsc(field === "category");
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Category",
      "Total Items Sold",
      "Total Sales (INR)",
      "Percentage Contribution (%)",
    ];
    const csvRows = filtered.map((r) => [
      r.category,
      r.itemsSold,
      r.totalSales.toFixed(2),
      r.sharePercent.toFixed(1),
    ]);
    if (exportRowsToCsv("category-sales-report", headers, csvRows)) {
      toast.success("Category sales report CSV exported");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Category Sales Reports"
        description="Compare total items sold, revenue, and percentage contribution across menu categories."
        icon={<Tags size={19} />}
        breadcrumbLabel="Category Sales Reports"
        onExportCsv={handleExportCsv}
        exportDisabled={filtered.length === 0}
      />

      <ReportFilterBar
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        hasActiveFilters={dateRange.preset !== "last30days" || searchTerm !== ""}
        onResetFilters={() => {
          setDateRange(DEFAULT_RANGE);
          setSearchTerm("");
        }}
        summaryText={`${filtered.length} categories · ${bounds.label || "All Time"}`}
      >
        <div className="group relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />
          <Input
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Filter category name..."
            aria-label="Filter category"
            className="h-10 bg-white pl-9 pr-9 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#141619]"
          />
          {searchTerm && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchTerm("")}
              className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </ReportFilterBar>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard
          title="Active Categories"
          value={filtered.length}
          subtitle="Categories with settled sales"
          icon={Tags}
          tone="neutral"
        />
        <StatCard
          title="Total Items Sold"
          value={totalItemsSold}
          subtitle="Quantities across categories"
          icon={UtensilsCrossed}
          tone="brand"
        />
        <StatCard
          title="Category Revenue"
          value={formatINR(totalSales)}
          subtitle="Paid item sales total"
          icon={IndianRupee}
          tone="success"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <ReportShareListCard
            title="Category Contribution Chart"
            subtitle="Percentage share of total sales"
            rows={filtered.map((r) => ({
              key: r.category,
              label: r.category,
              valueDisplay: formatINR(r.totalSales),
              subLabel: `${r.itemsSold} sold`,
              percent: r.sharePercent,
              barClass: "bg-[#A11D20] dark:bg-red-500",
            }))}
          />
        </div>

        <div className="xl:col-span-7">
          <DataTableContainer>
            <TableScrollWrapper>
              <ErpTable className="[&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
                <thead>
                  <tr>
                    <th>
                      <TableSortHeader
                        label="Category"
                        active={sortField === "category"}
                        direction={sortAsc ? "asc" : "desc"}
                        onClick={() => handleSort("category")}
                      />
                    </th>
                    <th className="text-center">
                      <TableSortHeader
                        label="Total Items Sold"
                        align="center"
                        active={sortField === "itemsSold"}
                        direction={sortAsc ? "asc" : "desc"}
                        onClick={() => handleSort("itemsSold")}
                      />
                    </th>
                    <th className="text-right">
                      <TableSortHeader
                        label="Total Sales"
                        align="right"
                        active={sortField === "totalSales"}
                        direction={sortAsc ? "asc" : "desc"}
                        onClick={() => handleSort("totalSales")}
                      />
                    </th>
                    <th className="text-right">
                      <TableSortHeader
                        label="Share %"
                        align="right"
                        active={sortField === "sharePercent"}
                        direction={sortAsc ? "asc" : "desc"}
                        onClick={() => handleSort("sharePercent")}
                      />
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.length > 0 ? (
                    filtered.map((row) => (
                      <tr
                        key={row.category}
                        className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                      >
                        <td className="font-semibold text-slate-900 dark:text-white">
                          {row.category}
                        </td>
                        <td className="text-center font-bold financial-value">
                          {row.itemsSold}
                        </td>
                        <td className="text-right font-semibold text-slate-900 financial-value dark:text-white">
                          {formatINR(row.totalSales)}
                        </td>
                        <td className="text-right font-semibold text-[#A11D20] financial-value dark:text-red-400">
                          {row.sharePercent.toFixed(1)}%
                        </td>
                      </tr>
                    ))
                  ) : (
                    <TableEmptyState
                      colSpan={4}
                      title="No category sales found"
                      description="No settled sales match the selected date range."
                    />
                  )}
                </tbody>
              </ErpTable>
            </TableScrollWrapper>
          </DataTableContainer>
        </div>
      </div>
    </div>
  );
}
