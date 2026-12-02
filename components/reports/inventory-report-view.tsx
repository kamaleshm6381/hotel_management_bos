"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Package,
  Search,
  X,
  XCircle,
} from "lucide-react";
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
  TableSortHeader,
} from "@/components/common/data-table";
import {
  ReportFilterBar,
  ReportPageHeader,
  useReportDataSources,
} from "@/components/reports/report-shell";
import { computeInventorySummary } from "@/features/reports/report-aggregations";
import { exportRowsToCsv } from "@/features/reports/report-export";
import { INVENTORY_CATEGORIES } from "@/features/inventory/inventory.types";

type InvSortKey = "name" | "category" | "currentStock" | "status";

export function InventoryReportView() {
  const { isClient, ingredients } = useReportDataSources();
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [sortField, setSortField] = useState<InvSortKey>("name");
  const [sortAsc, setSortAsc] = useState(true);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const summary = useMemo(
    () =>
      isClient
        ? computeInventorySummary(ingredients)
        : { totalCount: 0, inStockCount: 0, lowStockCount: 0, outOfStockCount: 0 },
    [ingredients, isClient]
  );

  const filtered = useMemo(() => {
    if (!isClient) return [];
    const q = searchTerm.trim().toLowerCase();
    return ingredients.filter((item) => {
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (categoryFilter !== "ALL" && item.category !== categoryFilter) {
        return false;
      }
      if (statusFilter !== "ALL" && item.status !== statusFilter) {
        return false;
      }
      return true;
    });
  }, [ingredients, searchTerm, categoryFilter, statusFilter, isClient]);

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortField === "name") cmp = a.name.localeCompare(b.name);
      else if (sortField === "category")
        cmp = a.category.localeCompare(b.category);
      else if (sortField === "currentStock")
        cmp = a.currentStock - b.currentStock;
      else cmp = a.status.localeCompare(b.status);
      return sortAsc ? cmp : -cmp;
    });
  }, [filtered, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = sorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const handleSort = (field: InvSortKey) => {
    setPage(1);
    if (sortField === field) setSortAsc((p) => !p);
    else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleReset = () => {
    setSearchTerm("");
    setCategoryFilter("ALL");
    setStatusFilter("ALL");
    setPage(1);
  };

  const handleExportCsv = () => {
    const headers = [
      "Ingredient Name",
      "Category",
      "Current Stock",
      "Minimum Stock",
      "Unit",
      "Stock Status",
      "Last Updated",
    ];
    const rows = sorted.map((i) => [
      i.name,
      i.category,
      i.currentStock,
      i.minStockLevel,
      i.unit,
      i.status,
      i.lastUpdated,
    ]);
    if (exportRowsToCsv("inventory-stock-report", headers, rows)) {
      toast.success("Inventory report CSV exported");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Inventory Reports"
        description="Review live kitchen stock levels, minimum thresholds, and stock status breakdown."
        icon={<Package size={19} />}
        breadcrumbLabel="Inventory Reports"
        onExportCsv={handleExportCsv}
        exportDisabled={sorted.length === 0}
      />

      <ReportFilterBar
        hasActiveFilters={
          searchTerm !== "" ||
          categoryFilter !== "ALL" ||
          statusFilter !== "ALL"
        }
        onResetFilters={handleReset}
        summaryText={`Showing ${sorted.length} of ${ingredients.length} ingredients`}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="group relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />
            <Input
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPage(1);
              }}
              placeholder="Search ingredient..."
              aria-label="Search ingredient"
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
              aria-label="Filter by category"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Categories</SelectItem>
              {INVENTORY_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={statusFilter}
            onValueChange={(val) => {
              setStatusFilter(val);
              setPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by stock status"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue placeholder="All Statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All Stock Statuses</SelectItem>
              <SelectItem value="In Stock">In Stock</SelectItem>
              <SelectItem value="Low Stock">Low Stock</SelectItem>
              <SelectItem value="Out of Stock">Out of Stock</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </ReportFilterBar>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Ingredients"
          value={summary.totalCount}
          subtitle="Tracked kitchen raw materials"
          icon={Package}
          tone="neutral"
        />
        <StatCard
          title="In Stock"
          value={summary.inStockCount}
          subtitle="Above minimum threshold"
          icon={CheckCircle2}
          tone="success"
        />
        <StatCard
          title="Low Stock"
          value={summary.lowStockCount}
          subtitle="Needs replenishment soon"
          icon={AlertTriangle}
          tone="warning"
        />
        <StatCard
          title="Out of Stock"
          value={summary.outOfStockCount}
          subtitle="Zero units left in kitchen"
          icon={XCircle}
          tone="danger"
        />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3 text-xs text-slate-600 dark:border-[#343A40] dark:bg-[#141619] dark:text-slate-300">
        <Info size={15} className="mt-0.5 shrink-0 text-[#A11D20] dark:text-red-400" />
        <p>
          Inventory valuation is omitted because unit purchase cost is not stored in existing ingredient schemas.
        </p>
      </div>

      <DataTableContainer>
        <TableScrollWrapper>
          <ErpTable className="min-w-[780px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
            <thead>
              <tr>
                <th>
                  <TableSortHeader
                    label="Ingredient Name"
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
                <th className="text-right">
                  <TableSortHeader
                    label="Current Stock"
                    align="right"
                    active={sortField === "currentStock"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("currentStock")}
                  />
                </th>
                <th className="text-right">Min Stock</th>
                <th>
                  <TableSortHeader
                    label="Stock Status"
                    active={sortField === "status"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("status")}
                  />
                </th>
                <th>Last Updated</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length > 0 ? (
                paginated.map((item) => (
                  <tr
                    key={item.id}
                    className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                  >
                    <td className="font-semibold text-slate-900 dark:text-white">
                      {item.name}
                    </td>
                    <td>
                      <span className="inline-flex h-6 items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                        {item.category}
                      </span>
                    </td>
                    <td className="text-right font-bold financial-value">
                      {item.currentStock} {item.unit}
                    </td>
                    <td className="text-right text-slate-600 financial-value dark:text-slate-300">
                      {item.minStockLevel} {item.unit}
                    </td>
                    <td>
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="text-xs text-slate-500 financial-value dark:text-slate-400">
                      {item.lastUpdated}
                    </td>
                  </tr>
                ))
              ) : (
                <TableEmptyState
                  colSpan={6}
                  title="No matching ingredients"
                  description="Try clearing search or category/status filters."
                />
              )}
            </tbody>
          </ErpTable>
        </TableScrollWrapper>

        {sorted.length > 0 && (
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={sorted.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemLabel="ingredients"
          />
        )}
      </DataTableContainer>
    </div>
  );
}
