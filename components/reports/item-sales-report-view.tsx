"use client";

import { useMemo, useState } from "react";
import { IndianRupee, Search, UtensilsCrossed, X } from "lucide-react";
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
import {
  DataTableContainer,
  ErpTable,
  TableEmptyState,
  TablePagination,
  TableScrollWrapper,
  TableSortHeader,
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
import {
  computeItemSalesRows,
  filterBillsByDateBounds,
} from "@/features/reports/report-aggregations";
import { exportRowsToCsv } from "@/features/reports/report-export";
import { formatINR } from "@/features/billing/bill-formatters";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "last30days",
  startDate: "",
  endDate: "",
};

type ItemSortKey = "name" | "category" | "quantitySold" | "averageSellingPrice" | "totalSales";

export function ItemSalesReportView() {
  const { isClient, bills, menuItems } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [sortField, setSortField] = useState<ItemSortKey>("totalSales");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const allItemRows = useMemo(() => {
    if (!isClient) return [];
    const scopedBills = filterBillsByDateBounds(bills, bounds);
    return computeItemSalesRows(scopedBills, menuItems);
  }, [bills, menuItems, bounds, isClient]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    for (const row of allItemRows) set.add(row.category);
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [allItemRows]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return allItemRows.filter((row) => {
      if (
        q &&
        !row.name.toLowerCase().includes(q) &&
        !row.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (categoryFilter !== "ALL" && row.category !== categoryFilter) {
        return false;
      }
      return true;
    });
  }, [allItemRows, searchTerm, categoryFilter]);

  const sortedItems = useMemo(() => {
    return [...filteredItems].sort((a, b) => {
      let cmp = 0;
      if (sortField === "name") cmp = a.name.localeCompare(b.name);
      else if (sortField === "category")
        cmp = a.category.localeCompare(b.category);
      else if (sortField === "quantitySold")
        cmp = a.quantitySold - b.quantitySold;
      else if (sortField === "averageSellingPrice")
        cmp = a.averageSellingPrice - b.averageSellingPrice;
      else cmp = a.totalSales - b.totalSales;
      return sortAsc ? cmp : -cmp;
    });
  }, [filteredItems, sortField, sortAsc]);

  const totals = useMemo(() => {
    const qty = sortedItems.reduce((s, i) => s + i.quantitySold, 0);
    const sales = sortedItems.reduce((s, i) => s + i.totalSales, 0);
    return { itemsCount: sortedItems.length, qty, sales };
  }, [sortedItems]);

  const totalPages = Math.max(1, Math.ceil(sortedItems.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = sortedItems.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSort = (field: ItemSortKey) => {
    setPage(1);
    if (sortField === field) setSortAsc((p) => !p);
    else {
      setSortField(field);
      setSortAsc(field === "name" || field === "category");
    }
  };

  const handleReset = () => {
    setDateRange(DEFAULT_RANGE);
    setSearchTerm("");
    setCategoryFilter("ALL");
    setPage(1);
  };

  const handleExportCsv = () => {
    const headers = [
      "Item Name",
      "Category",
      "Quantity Sold",
      "Average Selling Price (INR)",
      "Total Sales (INR)",
    ];
    const rows = sortedItems.map((i) => [
      i.name,
      i.category,
      i.quantitySold,
      i.averageSellingPrice.toFixed(2),
      i.totalSales.toFixed(2),
    ]);
    if (exportRowsToCsv("item-sales-report", headers, rows)) {
      toast.success("Item sales report CSV exported");
    }
  };

  const isFiltered =
    dateRange.preset !== "last30days" ||
    searchTerm !== "" ||
    categoryFilter !== "ALL";

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Item Sales Reports"
        description="Track unit quantities, revenue totals, and average selling prices by dish across paid bills."
        icon={<UtensilsCrossed size={19} />}
        breadcrumbLabel="Item Sales Reports"
        onExportCsv={handleExportCsv}
        exportDisabled={sortedItems.length === 0}
      />

      <ReportFilterBar
        dateRange={dateRange}
        onDateRangeChange={(next) => {
          setDateRange(next);
          setPage(1);
        }}
        hasActiveFilters={isFiltered}
        onResetFilters={handleReset}
        summaryText={`Showing ${sortedItems.length} dishes · ${totals.qty} units sold (${bounds.label || "All Time"})`}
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
              placeholder="Search dish name or category..."
              aria-label="Search dish name"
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
            value={categoryFilter}
            onValueChange={(val) => {
              setCategoryFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by menu category"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              {availableCategories.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </ReportFilterBar>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard
          title="Dishes Sold"
          value={totals.itemsCount}
          subtitle="Distinct items ordered in period"
          icon={UtensilsCrossed}
          tone="neutral"
        />
        <StatCard
          title="Total Units Sold"
          value={totals.qty}
          subtitle="Combined item portions"
          icon={UtensilsCrossed}
          tone="brand"
        />
        <StatCard
          title="Total Item Revenue"
          value={formatINR(totals.sales)}
          subtitle="Sum of settled line totals"
          icon={IndianRupee}
          tone="success"
        />
      </div>

      <DataTableContainer>
        <TableScrollWrapper>
          <ErpTable className="min-w-[760px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
            <thead>
              <tr>
                <th>
                  <TableSortHeader
                    label="Item Name"
                    active={sortField === "name"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("name")}
                  />
                </th>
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
                    label="Quantity Sold"
                    align="center"
                    active={sortField === "quantitySold"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("quantitySold")}
                  />
                </th>
                <th className="text-right">
                  <TableSortHeader
                    label="Avg Selling Price"
                    align="right"
                    active={sortField === "averageSellingPrice"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("averageSellingPrice")}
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
              </tr>
            </thead>
            <tbody>
              {paginated.length > 0 ? (
                paginated.map((row) => (
                  <tr
                    key={row.key}
                    className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                  >
                    <td className="font-semibold text-slate-900 dark:text-white">
                      {row.name}
                    </td>
                    <td>
                      <span className="inline-flex h-6 items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                        {row.category}
                      </span>
                    </td>
                    <td className="text-center font-bold financial-value">
                      {row.quantitySold}
                    </td>
                    <td className="text-right text-slate-600 financial-value dark:text-slate-300">
                      {formatINR(row.averageSellingPrice)}
                    </td>
                    <td className="text-right font-semibold text-slate-900 financial-value dark:text-white">
                      {formatINR(row.totalSales)}
                    </td>
                  </tr>
                ))
              ) : (
                <TableEmptyState
                  colSpan={5}
                  title="No item sales matching your filters"
                  description="Try clearing search or picking a broader date range."
                />
              )}
            </tbody>
          </ErpTable>
        </TableScrollWrapper>

        {sortedItems.length > 0 && (
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={sortedItems.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemLabel="items"
          />
        )}
      </DataTableContainer>
    </div>
  );
}
