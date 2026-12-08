"use client";

import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";
import {
  Boxes,
  Plus,
  Search,
  History,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  RotateCcw,
  Calendar,
  Scale,
  X,
} from "lucide-react";

import { usePermission } from "@/hooks/use-permission";
import { useInventoryStore } from "@/stores/inventory.store";
import { useNotificationStore } from "@/stores/notification.store";
import {
  INVENTORY_CATEGORIES,
  type InventoryItem,
  type StockMovementRecord,
} from "@/features/inventory/inventory.types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { PageHeader } from "@/components/common/page-header";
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
import { IngredientDialog } from "@/components/inventory/ingredient-dialog";
import { StockAdjustmentDialog } from "@/components/inventory/stock-adjustment-dialog";
import { StockHistoryModal } from "@/components/inventory/stock-history-modal";
import { cn } from "@/lib/utils";

type SortField = "name" | "category" | "currentStock" | "status";

const emptySubscribe = () => () => {};

function formatStockQty(value: number): string {
  return Number.isInteger(value)
    ? value.toString()
    : Number(value.toFixed(2)).toString();
}

function formatSignedUnitMap(
  totalsByUnit: Map<string, number>,
  mode: "positive" | "negative" | "signed"
): string {
  if (totalsByUnit.size === 0) return "0";

  const parts: string[] = [];
  totalsByUnit.forEach((amount, unit) => {
    const absText = formatStockQty(Math.abs(amount));
    if (mode === "positive") {
      parts.push(`+${absText} ${unit}`);
    } else if (mode === "negative") {
      parts.push(`-${absText} ${unit}`);
    } else {
      const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
      parts.push(`${sign}${absText} ${unit}`);
    }
  });

  return parts.join(" · ");
}

function summarizeMovementMetrics(records: StockMovementRecord[]) {
  const inTotals = new Map<string, number>();
  const outTotals = new Map<string, number>();
  const netTotals = new Map<string, number>();

  let stockInCount = 0;
  let stockOutCount = 0;

  for (const record of records) {
    const qty = Number(record.quantityChanged) || 0;
    const unit = record.unit || "";

    if (record.movementType === "Stock In") {
      stockInCount += 1;
      inTotals.set(unit, (inTotals.get(unit) || 0) + qty);
      netTotals.set(unit, (netTotals.get(unit) || 0) + qty);
    } else {
      stockOutCount += 1;
      outTotals.set(unit, (outTotals.get(unit) || 0) + qty);
      netTotals.set(unit, (netTotals.get(unit) || 0) - qty);
    }
  }

  let netDirection: "positive" | "negative" | "neutral" = "neutral";
  const netValues = Array.from(netTotals.values());
  if (netValues.length > 0) {
    if (netValues.every((v) => v > 0)) {
      netDirection = "positive";
    } else if (netValues.every((v) => v < 0)) {
      netDirection = "negative";
    }
  }

  return {
    totalCount: records.length,
    stockInCount,
    stockOutCount,
    stockInDisplay: formatSignedUnitMap(inTotals, "positive"),
    stockOutDisplay: formatSignedUnitMap(outTotals, "negative"),
    netDisplay: formatSignedUnitMap(netTotals, "signed"),
    netDirection,
  };
}

function InventorySearchSync({
  onSync,
}: {
  onSync: (search: string, tab: "ingredients" | "history") => void;
}) {
  const searchParams = useSearchParams();
  const searchParam = searchParams.get("search");
  const tabParam = searchParams.get("tab");

  useEffect(() => {
    if (!searchParam && tabParam !== "history") return;
    onSync(searchParam ?? "", tabParam === "history" ? "history" : "ingredients");
  }, [searchParam, tabParam, onSync]);

  return null;
}

export function InventoryManagement() {
  const ingredients = useInventoryStore((state) => state.ingredients);
  const history = useInventoryStore((state) => state.history);
  const loaded = useInventoryStore((state) => state.loaded);
  const loadInventory = useInventoryStore((state) => state.loadInventory);
  const deleteIngredient = useInventoryStore((state) => state.deleteIngredient);

  const canCreateInventory = usePermission("inventory.create");
  const canEditInventory = usePermission("inventory.edit");
  const canAdjustInventory = usePermission("inventory.adjust");
  const canDeleteInventory = usePermission("inventory.delete");

  const loadNotifications = useNotificationStore(
    (state) => state.loadNotifications
  );

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [activeTab, setActiveTab] = useState<"ingredients" | "history">(
    "ingredients"
  );

  // Ingredients filters
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Sorting state
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortAscending, setSortAscending] = useState(true);

  // History filters
  const [historySearch, setHistorySearch] = useState("");
  const [historyTypeFilter, setHistoryTypeFilter] = useState<string>("ALL");
  const [historyDateFilter, setHistoryDateFilter] = useState<string>("all");
  const [historyParticularDate, setHistoryParticularDate] = useState<string>("");
  const [historyStartDate, setHistoryStartDate] = useState<string>("");
  const [historyEndDate, setHistoryEndDate] = useState<string>("");

  // Dialog states
  const [ingredientDialogOpen, setIngredientDialogOpen] = useState(false);
  const [itemToEdit, setItemToEdit] = useState<InventoryItem | null>(null);

  const [adjustmentDialogOpen, setAdjustmentDialogOpen] = useState(false);
  const [adjustmentMode, setAdjustmentMode] = useState<"add" | "reduce">("add");
  const [selectedIngredient, setSelectedIngredient] =
    useState<InventoryItem | null>(null);

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyIngredient, setHistoryIngredient] =
    useState<InventoryItem | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);

  useEffect(() => {
    if (!loaded) {
      loadInventory();
      loadNotifications();
    }
  }, [loaded, loadInventory, loadNotifications]);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = ingredients.length;
    const inStock = ingredients.filter((i) => i.status === "In Stock").length;
    const lowStock = ingredients.filter((i) => i.status === "Low Stock").length;
    const outOfStock = ingredients.filter(
      (i) => i.status === "Out of Stock"
    ).length;

    return { total, inStock, lowStock, outOfStock };
  }, [ingredients]);

  // Filtered & sorted ingredients
  const filteredIngredients = useMemo(() => {
    return ingredients.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        Boolean(
          item.notes &&
            item.notes.toLowerCase().includes(searchQuery.toLowerCase())
        );

      const matchesCategory =
        categoryFilter === "ALL" || item.category === categoryFilter;

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [ingredients, searchQuery, categoryFilter, statusFilter]);

  const sortedIngredients = useMemo(() => {
    return [...filteredIngredients].sort((a, b) => {
      let result = 0;
      if (sortField === "name") {
        result = a.name.localeCompare(b.name);
      } else if (sortField === "category") {
        result = a.category.localeCompare(b.category);
      } else if (sortField === "currentStock") {
        result = a.currentStock - b.currentStock;
      } else if (sortField === "status") {
        result = a.status.localeCompare(b.status);
      }
      return sortAscending ? result : -result;
    });
  }, [filteredIngredients, sortField, sortAscending]);

  const handleSort = (field: SortField) => {
    setCurrentPage(1);
    if (sortField === field) {
      setSortAscending((prev) => !prev);
    } else {
      setSortField(field);
      setSortAscending(true);
    }
  };

  // Filtered stock movements
  const filteredHistory = useMemo(() => {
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
      .filter((record) => {
        const matchesSearch =
          record.ingredientName
            .toLowerCase()
            .includes(historySearch.toLowerCase()) ||
          record.reason.toLowerCase().includes(historySearch.toLowerCase()) ||
          Boolean(
            record.notes &&
              record.notes.toLowerCase().includes(historySearch.toLowerCase())
          );

        const matchesType =
          historyTypeFilter === "ALL" ||
          record.movementType === historyTypeFilter;

        if (!matchesSearch || !matchesType) return false;

        if (historyDateFilter !== "all") {
          const recTime = new Date(record.createdAt).getTime();
          if (isNaN(recTime)) return true;

          if (historyDateFilter === "today") {
            if (
              recTime < todayStart ||
              recTime > todayStart + 24 * 60 * 60 * 1000 - 1
            ) {
              return false;
            }
          } else if (historyDateFilter === "yesterday") {
            if (recTime < yesterdayStart || recTime > yesterdayEnd) {
              return false;
            }
          } else if (historyDateFilter === "last7days") {
            if (recTime < sevenDaysAgo) {
              return false;
            }
          } else if (historyDateFilter === "last30days") {
            if (recTime < thirtyDaysAgo) {
              return false;
            }
          } else if (historyDateFilter === "particular") {
            if (historyParticularDate) {
              const [y, m, d] = historyParticularDate.split("-").map(Number);
              const start = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
              const end = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
              if (recTime < start || recTime > end) return false;
            }
          } else if (historyDateFilter === "custom") {
            if (historyStartDate) {
              const [sy, sm, sd] = historyStartDate.split("-").map(Number);
              const start = new Date(sy, sm - 1, sd, 0, 0, 0, 0).getTime();
              if (recTime < start) return false;
            }
            if (historyEndDate) {
              const [ey, em, ed] = historyEndDate.split("-").map(Number);
              const end = new Date(ey, em - 1, ed, 23, 59, 59, 999).getTime();
              if (recTime > end) return false;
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
    historySearch,
    historyTypeFilter,
    historyDateFilter,
    historyParticularDate,
    historyStartDate,
    historyEndDate,
    isClient,
  ]);

  // Pagination state (Raw Materials)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const totalPages = Math.max(
    1,
    Math.ceil(sortedIngredients.length / pageSize)
  );
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedIngredients = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return sortedIngredients.slice(startIndex, startIndex + pageSize);
  }, [sortedIngredients, safeCurrentPage, pageSize]);

  // Pagination state (Movements)
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  const historyTotalPages = Math.max(
    1,
    Math.ceil(filteredHistory.length / historyPageSize)
  );
  const safeHistoryPage = Math.min(historyPage, historyTotalPages);

  const paginatedHistory = useMemo(() => {
    const startIndex = (safeHistoryPage - 1) * historyPageSize;
    return filteredHistory.slice(startIndex, startIndex + historyPageSize);
  }, [filteredHistory, safeHistoryPage, historyPageSize]);

  const movementMetrics = useMemo(
    () => summarizeMovementMetrics(filteredHistory),
    [filteredHistory]
  );

  const handleQuerySync = useCallback(
    (search: string, tab: "ingredients" | "history") => {
      queueMicrotask(() => {
        setActiveTab(tab);
        if (tab === "history") {
          if (search) setHistorySearch(search);
          setHistoryPage(1);
        } else {
          if (search) setSearchQuery(search);
          setCurrentPage(1);
        }
      });
    },
    []
  );

  // Actions
  const handleOpenAddIngredient = () => {
    setItemToEdit(null);
    setIngredientDialogOpen(true);
  };

  const handleOpenEditIngredient = (item: InventoryItem) => {
    setItemToEdit(item);
    setIngredientDialogOpen(true);
  };

  const handleOpenAddStock = (item: InventoryItem) => {
    setSelectedIngredient(item);
    setAdjustmentMode("add");
    setAdjustmentDialogOpen(true);
  };

  const handleOpenReduceStock = (item: InventoryItem) => {
    setSelectedIngredient(item);
    setAdjustmentMode("reduce");
    setAdjustmentDialogOpen(true);
  };

  const handleOpenIngredientHistory = (item: InventoryItem) => {
    setHistoryIngredient(item);
    setHistoryModalOpen(true);
  };

  const handleOpenDeleteConfirm = (item: InventoryItem) => {
    setItemToDelete(item);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (itemToDelete) {
      deleteIngredient(itemToDelete.id);
      toast.success(`Deleted "${itemToDelete.name}" from inventory.`);
      setItemToDelete(null);
      setDeleteDialogOpen(false);
    }
  };

  const clearFilters = () => {
    if (activeTab === "ingredients") {
      setSearchQuery("");
      setCategoryFilter("ALL");
      setStatusFilter("ALL");
      setCurrentPage(1);
    } else {
      setHistorySearch("");
      setHistoryTypeFilter("ALL");
      setHistoryDateFilter("all");
      setHistoryParticularDate("");
      setHistoryStartDate("");
      setHistoryEndDate("");
      setHistoryPage(1);
    }
  };

  const isFiltered =
    (activeTab === "ingredients" &&
      (searchQuery !== "" ||
        categoryFilter !== "ALL" ||
        statusFilter !== "ALL")) ||
    (activeTab === "history" &&
      (historySearch !== "" ||
        historyTypeFilter !== "ALL" ||
        historyDateFilter !== "all" ||
        historyParticularDate !== "" ||
        historyStartDate !== "" ||
        historyEndDate !== ""));

  return (
    <div className="space-y-4 sm:space-y-5">
      <Suspense fallback={null}>
        <InventorySearchSync onSync={handleQuerySync} />
      </Suspense>
      {/* Page Header */}
      <PageHeader
        title="Inventory Management"
        description="Track kitchen raw materials, adjust stock levels, and audit movement history logs."
        icon={<Boxes size={19} />}
        className="pb-3.5"
        actions={
          <div className="flex flex-wrap items-center gap-2.5">
            {/* View Switcher Pill */}
            <div className="flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-2xs dark:border-[#343A40] dark:bg-[#1E2226]">
              <button
                type="button"
                onClick={() => setActiveTab("ingredients")}
                className={cn(
                  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                  activeTab === "ingredients"
                    ? "bg-[#A11D20] text-white shadow-xs dark:bg-[#B91C1C]"
                    : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#252A30] dark:hover:text-white"
                )}
              >
                <Boxes size={14} />
                <span className="financial-value">
                  Raw Materials ({ingredients.length})
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("history")}
                className={cn(
                  "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                  activeTab === "history"
                    ? "bg-[#A11D20] text-white shadow-xs dark:bg-[#B91C1C]"
                    : "text-slate-600 hover:bg-slate-100/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#252A30] dark:hover:text-white"
                )}
              >
                <History size={14} />
                <span className="financial-value">
                  Stock Movements ({history.length})
                </span>
              </button>
            </div>

            {canCreateInventory && (
              <Button
                type="button"
                onClick={handleOpenAddIngredient}
                className="h-9 gap-1.5 bg-[#A11D20] px-3.5 font-semibold text-white shadow-xs hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
              >
                <Plus size={16} />
                <span>Add Ingredient</span>
              </Button>
            )}
          </div>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Ingredients"
          value={metrics.total}
          subtitle="Total items tracked in inventory"
          icon={Boxes}
          tone="neutral"
          onClick={() => {
            setActiveTab("ingredients");
            setStatusFilter("ALL");
            setCurrentPage(1);
          }}
        />
        <StatCard
          title="In Stock Items"
          value={metrics.inStock}
          subtitle="Sufficient stock above minimum"
          icon={CheckCircle2}
          tone="success"
          active={activeTab === "ingredients" && statusFilter === "In Stock"}
          onClick={() => {
            setActiveTab("ingredients");
            setStatusFilter((prev) => (prev === "In Stock" ? "ALL" : "In Stock"));
            setCurrentPage(1);
          }}
        />
        <StatCard
          title="Low Stock Alerts"
          value={metrics.lowStock}
          subtitle="At or below minimum threshold"
          icon={AlertTriangle}
          tone="warning"
          active={activeTab === "ingredients" && statusFilter === "Low Stock"}
          onClick={() => {
            setActiveTab("ingredients");
            setStatusFilter((prev) =>
              prev === "Low Stock" ? "ALL" : "Low Stock"
            );
            setCurrentPage(1);
          }}
        />
        <StatCard
          title="Out of Stock Items"
          value={metrics.outOfStock}
          subtitle="Zero units remaining in kitchen"
          icon={XCircle}
          tone="danger"
          active={activeTab === "ingredients" && statusFilter === "Out of Stock"}
          onClick={() => {
            setActiveTab("ingredients");
            setStatusFilter((prev) =>
              prev === "Out of Stock" ? "ALL" : "Out of Stock"
            );
            setCurrentPage(1);
          }}
        />
      </div>

      {/* Filter and Search Bar Card */}
      <div className="stat-card-erp space-y-3 p-3.5">
        {activeTab === "ingredients" ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="group relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-150 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search raw materials..."
                aria-label="Search raw materials"
                className="h-10 bg-white pl-9 pr-9 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#141619]"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  title="Clear search"
                  onClick={() => {
                    setSearchQuery("");
                    setCurrentPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:hover:bg-[#252A30] dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <Select
              value={categoryFilter}
              onValueChange={(val) => {
                setCategoryFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by category"
                className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              >
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">
                  All Categories ({ingredients.length})
                </SelectItem>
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
                setCurrentPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by status"
                className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              >
                <SelectValue placeholder="All Stock Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Stock Statuses</SelectItem>
                <SelectItem value="In Stock">
                  In Stock ({metrics.inStock})
                </SelectItem>
                <SelectItem value="Low Stock">
                  Low Stock ({metrics.lowStock})
                </SelectItem>
                <SelectItem value="Out of Stock">
                  Out of Stock ({metrics.outOfStock})
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="group relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-150 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />
                <Input
                  value={historySearch}
                  onChange={(e) => {
                    setHistorySearch(e.target.value);
                    setHistoryPage(1);
                  }}
                  placeholder="Search movement history..."
                  aria-label="Search movement history"
                  className="h-10 bg-white pl-9 pr-9 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#141619]"
                />
                {historySearch && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    title="Clear search"
                    onClick={() => {
                      setHistorySearch("");
                      setHistoryPage(1);
                    }}
                    className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:hover:bg-[#252A30] dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              <Select
                value={historyTypeFilter}
                onValueChange={(val) => {
                  setHistoryTypeFilter(val);
                  setHistoryPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15">
                  <SelectValue placeholder="All Movement Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Movement Types</SelectItem>
                  <SelectItem value="Stock In">Stock In (Added)</SelectItem>
                  <SelectItem value="Stock Out">
                    Stock Out (Used / Reduced)
                  </SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={historyDateFilter}
                onValueChange={(val) => {
                  setHistoryDateFilter(val);
                  setHistoryPage(1);
                }}
              >
                <SelectTrigger className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15">
                  <SelectValue placeholder="All Dates" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Dates</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="yesterday">Yesterday</SelectItem>
                  <SelectItem value="last7days">Last 7 Days</SelectItem>
                  <SelectItem value="last30days">Last 30 Days</SelectItem>
                  <SelectItem value="particular">
                    Particular Date (Single Day)
                  </SelectItem>
                  <SelectItem value="custom">
                    Custom Date Period (Range)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {historyDateFilter === "particular" && (
              <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
                <div className="flex items-center gap-2">
                  <Calendar
                    size={15}
                    className="text-[#991B1B] dark:text-red-400"
                  />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Choose Particular Date:
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={historyParticularDate}
                    onChange={(e) => {
                      setHistoryParticularDate(e.target.value);
                      setHistoryPage(1);
                    }}
                    className="h-8 w-44 text-xs"
                  />
                  {historyParticularDate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setHistoryParticularDate("")}
                      className="h-8 px-2 text-xs text-red-600"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )}

            {historyDateFilter === "custom" && (
              <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
                <div className="flex items-center gap-2">
                  <Calendar
                    size={15}
                    className="text-[#991B1B] dark:text-red-400"
                  />
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Select Date Range:
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <span>From:</span>
                    <Input
                      type="date"
                      value={historyStartDate}
                      onChange={(e) => {
                        setHistoryStartDate(e.target.value);
                        setHistoryPage(1);
                      }}
                      className="h-8 w-38 text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                    <span>To:</span>
                    <Input
                      type="date"
                      value={historyEndDate}
                      onChange={(e) => {
                        setHistoryEndDate(e.target.value);
                        setHistoryPage(1);
                      }}
                      className="h-8 w-38 text-xs"
                    />
                  </div>
                  {(historyStartDate || historyEndDate) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setHistoryStartDate("");
                        setHistoryEndDate("");
                      }}
                      className="h-8 px-2 text-xs text-red-600"
                    >
                      Clear Period
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Toolbar Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-2.5 dark:border-[#343A40]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            {activeTab === "ingredients" ? (
              <span>
                Showing{" "}
                <span className="font-bold text-[#A11D20] dark:text-red-400 financial-value">
                  {sortedIngredients.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-900 dark:text-white financial-value">
                  {ingredients.length}
                </span>{" "}
                raw materials
              </span>
            ) : (
              <span>
                Showing{" "}
                <span className="font-bold text-[#A11D20] dark:text-red-400 financial-value">
                  {filteredHistory.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-900 dark:text-white financial-value">
                  {history.length}
                </span>{" "}
                stock movements
              </span>
            )}

            {activeTab === "ingredients" && categoryFilter !== "ALL" && (
              <Badge variant="brand">Category: {categoryFilter}</Badge>
            )}

            {activeTab === "ingredients" && statusFilter !== "ALL" && (
              <Badge variant="brand">Status: {statusFilter}</Badge>
            )}

            {isFiltered && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-7 gap-1 px-2 text-xs font-semibold text-[#A11D20] hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <RotateCcw className="h-3 w-3" />
                Clear Filters
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Content Table */}
      {activeTab === "ingredients" ? (
        <DataTableContainer>
          <TableScrollWrapper>
            <ErpTable className="min-w-[880px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-3">
              <thead>
                <tr>
                  <th>
                    <TableSortHeader
                      label="Raw Material"
                      active={sortField === "name"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("name")}
                    />
                  </th>
                  <th>
                    <TableSortHeader
                      label="Category"
                      active={sortField === "category"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("category")}
                    />
                  </th>
                  <th className="text-right">
                    <TableSortHeader
                      label="Current Stock"
                      align="right"
                      active={sortField === "currentStock"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("currentStock")}
                    />
                  </th>
                  <th className="text-center">Unit</th>
                  <th className="text-right">Min Stock</th>
                  <th>
                    <TableSortHeader
                      label="Status"
                      active={sortField === "status"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("status")}
                    />
                  </th>
                  <th className="text-center">Quick Stock</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>

              <tbody>
                {paginatedIngredients.length === 0 ? (
                  <TableEmptyState
                    colSpan={8}
                    icon={<Layers size={22} />}
                    title="No raw materials found"
                    description={
                      searchQuery ||
                      categoryFilter !== "ALL" ||
                      statusFilter !== "ALL"
                        ? "Try adjusting your search query or filters."
                        : "Get started by adding raw materials to inventory."
                    }
                    action={
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleOpenAddIngredient}
                          className="gap-1.5 bg-[#A11D20] text-white hover:bg-[#7A1216]"
                        >
                          <Plus size={14} />
                          Add Ingredient
                        </Button>
                        {isFiltered && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={clearFilters}
                          >
                            Clear Filters
                          </Button>
                        )}
                      </div>
                    }
                  />
                ) : (
                  paginatedIngredients.map((item) => (
                    <tr
                      key={item.id}
                      className="even:bg-slate-50/40 dark:even:bg-white/[0.015]"
                    >
                      <td>
                        <div className="text-[13.5px] font-semibold leading-snug text-slate-900 dark:text-white">
                          {item.name}
                        </div>
                        {item.notes && (
                          <span
                            title={item.notes}
                            className="mt-0.5 block max-w-[240px] truncate text-xs text-slate-500 dark:text-slate-400"
                          >
                            {item.notes}
                          </span>
                        )}
                      </td>

                      <td>
                        <span className="inline-flex h-6 items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                          {item.category}
                        </span>
                      </td>

                      <td className="text-right font-bold financial-value">
                        <span
                          className={cn(
                            "text-sm sm:text-[15px]",
                            item.currentStock === 0
                              ? "text-red-600 dark:text-red-400"
                              : item.currentStock <= item.minStockLevel
                              ? "text-amber-600 dark:text-amber-400"
                              : "text-emerald-600 dark:text-emerald-400"
                          )}
                        >
                          {item.currentStock}
                        </span>
                      </td>

                      <td className="text-center">
                        <span className="inline-flex rounded bg-slate-100/90 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-[#252A30] dark:text-slate-300">
                          {item.unit}
                        </span>
                      </td>

                      <td className="text-right text-xs font-medium text-slate-600 dark:text-slate-300 financial-value whitespace-nowrap">
                        {item.minStockLevel} {item.unit}
                      </td>

                      <td className="whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>

                      <td className="text-center whitespace-nowrap">
                        {canAdjustInventory ? (
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenAddStock(item)}
                              className="inline-flex h-7.5 min-w-[66px] cursor-pointer items-center justify-center gap-1 rounded-md border border-emerald-200 bg-emerald-50/90 px-2.5 text-xs font-semibold text-emerald-700 transition-colors duration-150 hover:border-emerald-300 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 motion-reduce:transition-none dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300 dark:hover:bg-emerald-950/70"
                              title="Add Stock (Stock In)"
                              aria-label={`Add stock for ${item.name}`}
                            >
                              <ArrowUpRight size={13} />
                              <span>Add</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOpenReduceStock(item)}
                              className="inline-flex h-7.5 min-w-[74px] cursor-pointer items-center justify-center gap-1 rounded-md border border-red-200 bg-red-50/90 px-2.5 text-xs font-semibold text-red-700 transition-colors duration-150 hover:border-red-300 hover:bg-red-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 motion-reduce:transition-none dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:hover:bg-red-950/70"
                              title="Reduce Stock (Stock Out)"
                              aria-label={`Reduce stock for ${item.name}`}
                            >
                              <ArrowDownRight size={13} />
                              <span>Reduce</span>
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 dark:text-slate-500">
                            Restricted
                          </span>
                        )}
                      </td>

                      <td className="text-center whitespace-nowrap">
                        <div className="inline-flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenIngredientHistory(item)}
                            className="table-action-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] hover:border-blue-300 hover:bg-blue-50/60 hover:text-blue-600 dark:hover:border-blue-700 dark:hover:bg-blue-950/35 dark:hover:text-blue-400"
                            title="View Movement History"
                            aria-label={`View history for ${item.name}`}
                          >
                            <History size={14} />
                          </button>

                          {canEditInventory && (
                            <button
                              type="button"
                              onClick={() => handleOpenEditIngredient(item)}
                              className="table-action-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] hover:border-[#A11D20]/45 hover:bg-red-50/60 hover:text-[#A11D20] dark:hover:border-red-500/45 dark:hover:bg-red-950/35 dark:hover:text-red-400"
                              title="Edit Ingredient"
                              aria-label={`Edit ${item.name}`}
                            >
                              <Pencil size={14} />
                            </button>
                          )}

                          {canDeleteInventory && (
                            <button
                              type="button"
                              onClick={() => handleOpenDeleteConfirm(item)}
                              className="table-action-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                              title="Delete Ingredient"
                              aria-label={`Delete ${item.name}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </ErpTable>
          </TableScrollWrapper>

          {sortedIngredients.length > 0 && (
            <TablePagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              totalItems={sortedIngredients.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              itemLabel="ingredients"
            />
          )}
        </DataTableContainer>
      ) : (
        <div className="space-y-4">
          {/* Stock Movement Summary Cards */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
            <StatCard
              title="Stock In"
              value={movementMetrics.stockInDisplay}
              subtitle={`${movementMetrics.stockInCount} addition ${
                movementMetrics.stockInCount === 1 ? "entry" : "entries"
              } in view`}
              icon={ArrowUpRight}
              tone="success"
            />
            <StatCard
              title="Stock Out"
              value={movementMetrics.stockOutDisplay}
              subtitle={`${movementMetrics.stockOutCount} reduction ${
                movementMetrics.stockOutCount === 1 ? "entry" : "entries"
              } in view`}
              icon={ArrowDownRight}
              tone="danger"
            />
            <StatCard
              title="Net Movement"
              value={movementMetrics.netDisplay}
              subtitle={`${movementMetrics.totalCount} total movement ${
                movementMetrics.totalCount === 1 ? "log" : "logs"
              }`}
              icon={Scale}
              tone={
                movementMetrics.netDirection === "positive"
                  ? "success"
                  : movementMetrics.netDirection === "negative"
                  ? "danger"
                  : "neutral"
              }
            />
          </div>

          <DataTableContainer>
            <TableScrollWrapper>
              <ErpTable className="min-w-[880px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-3">
                <thead>
                  <tr>
                    <th>Date &amp; Time</th>
                    <th>Raw Material</th>
                    <th>Movement Type</th>
                    <th className="text-right">Quantity</th>
                    <th className="text-center">Previous → New</th>
                    <th>Reason</th>
                    <th>Notes</th>
                  </tr>
                </thead>

                <tbody>
                  {paginatedHistory.length === 0 ? (
                    <TableEmptyState
                      colSpan={7}
                      icon={<History size={22} />}
                      title="No stock movements found"
                      description="Movements recorded from Add Stock and Reduce Stock will appear here."
                      action={
                        isFiltered ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={clearFilters}
                          >
                            Clear Filters
                          </Button>
                        ) : undefined
                      }
                    />
                  ) : (
                    paginatedHistory.map((record) => {
                      const isStockIn = record.movementType === "Stock In";
                      return (
                        <tr
                          key={record.id}
                          className="even:bg-slate-50/40 dark:even:bg-white/[0.015]"
                        >
                          <td className="whitespace-nowrap text-xs font-medium text-slate-600 dark:text-slate-300 financial-value">
                            <div className="flex items-center gap-1.5">
                              <Clock
                                size={13}
                                className="shrink-0 text-slate-400"
                              />
                              <span>{record.date}</span>
                            </div>
                          </td>

                          <td className="font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                            {record.ingredientName}
                          </td>

                          <td className="whitespace-nowrap">
                            <StatusBadge status={record.movementType} />
                          </td>

                          <td className="text-right font-bold whitespace-nowrap financial-value">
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

                          <td className="text-center whitespace-nowrap text-xs text-slate-600 dark:text-slate-300 financial-value">
                            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/80 bg-slate-50/80 px-2 py-0.5 dark:border-[#343A40] dark:bg-[#191C20]">
                              <span>{record.previousStock}</span>
                              <span className="text-slate-400">→</span>
                              <span className="font-bold text-slate-900 dark:text-white">
                                {record.newStock} {record.unit}
                              </span>
                            </span>
                          </td>

                          <td className="whitespace-nowrap">
                            <span className="inline-flex h-6 items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                              {record.reason}
                            </span>
                          </td>

                          <td className="max-w-[260px] text-xs text-slate-500 dark:text-slate-400">
                            <p
                              title={record.notes || undefined}
                              className="line-clamp-2 leading-relaxed"
                            >
                              {record.notes || "—"}
                            </p>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </ErpTable>
            </TableScrollWrapper>

            {filteredHistory.length > 0 && (
              <TablePagination
                currentPage={safeHistoryPage}
                totalPages={historyTotalPages}
                totalItems={filteredHistory.length}
                pageSize={historyPageSize}
                onPageChange={setHistoryPage}
                onPageSizeChange={(size) => {
                  setHistoryPageSize(size);
                  setHistoryPage(1);
                }}
                itemLabel="movements"
              />
            )}
          </DataTableContainer>
        </div>
      )}

      {/* Modals */}
      <IngredientDialog
        open={ingredientDialogOpen}
        onOpenChange={setIngredientDialogOpen}
        itemToEdit={itemToEdit}
      />

      <StockAdjustmentDialog
        open={adjustmentDialogOpen}
        onOpenChange={setAdjustmentDialogOpen}
        mode={adjustmentMode}
        ingredient={selectedIngredient}
      />

      <StockHistoryModal
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
        ingredient={historyIngredient}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-red-600 dark:text-red-400">
              Delete Ingredient?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-600 dark:text-slate-400">
              Are you sure you want to delete{" "}
              <span className="font-bold text-slate-900 dark:text-white">
                {itemToDelete?.name}
              </span>
              ? This raw material will be removed from your active inventory
              tracking and cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-red-600 text-white hover:bg-red-700 font-semibold"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
