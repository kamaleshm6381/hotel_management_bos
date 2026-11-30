"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Boxes,
  Plus,
  Search,
  Filter,
  History,
  Pencil,
  Trash2,
  ArrowUpRight,
  ArrowDownRight,
  ArrowUpDown,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Layers,
  RotateCcw,
  Calendar,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { useInventoryStore } from "@/stores/inventory.store";
import { useNotificationStore } from "@/stores/notification.store";
import {
  INVENTORY_CATEGORIES,
  type InventoryItem,
  type StockStatus,
} from "@/features/inventory/inventory.types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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

import { IngredientDialog } from "@/components/inventory/ingredient-dialog";
import { StockAdjustmentDialog } from "@/components/inventory/stock-adjustment-dialog";
import { StockHistoryModal } from "@/components/inventory/stock-history-modal";

type SortField = "name" | "category" | "currentStock" | "status";

export function InventoryManagement() {
  const ingredients = useInventoryStore((state) => state.ingredients);
  const history = useInventoryStore((state) => state.history);
  const loaded = useInventoryStore((state) => state.loaded);
  const loadInventory = useInventoryStore((state) => state.loadInventory);
  const deleteIngredient = useInventoryStore((state) => state.deleteIngredient);

  const loadNotifications = useNotificationStore(
    (state) => state.loadNotifications
  );

  // Active view: "ingredients" or "history"
  const [activeTab, setActiveTab] = useState<"ingredients" | "history">("ingredients");

  // Search & filter states for Ingredients
  const [searchQuery, setSearchQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");

  // Sorting state
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortAscending, setSortAscending] = useState(true);

  // Filter states for History tab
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
  const [selectedIngredient, setSelectedIngredient] = useState<InventoryItem | null>(null);

  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [historyIngredient, setHistoryIngredient] = useState<InventoryItem | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<InventoryItem | null>(null);

  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  useEffect(() => {
    setCurrentDate(new Date());
    if (!loaded) {
      loadInventory();
      loadNotifications();
    }
  }, [loaded, loadInventory, loadNotifications]);

  // Check URL query on mount (e.g. from notifications "View Inventory")
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const searchParam = params.get("search");
      if (searchParam) {
        setSearchQuery(searchParam);
        setActiveTab("ingredients");
      }
    }
  }, []);

  // Summary Metrics
  const metrics = useMemo(() => {
    const total = ingredients.length;
    const inStock = ingredients.filter((i) => i.status === "In Stock").length;
    const lowStock = ingredients.filter((i) => i.status === "Low Stock").length;
    const outOfStock = ingredients.filter((i) => i.status === "Out of Stock").length;

    return { total, inStock, lowStock, outOfStock };
  }, [ingredients]);

  // Filtered ingredients
  const filteredIngredients = useMemo(() => {
    return ingredients.filter((item) => {
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
        Boolean(item.notes && item.notes.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesCategory =
        categoryFilter === "ALL" || item.category === categoryFilter;

      const matchesStatus =
        statusFilter === "ALL" || item.status === statusFilter;

      return matchesSearch && matchesCategory && matchesStatus;
    });
  }, [ingredients, searchQuery, categoryFilter, statusFilter]);

  // Sorted ingredients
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

  // Sorting handler
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAscending((prev) => !prev);
    } else {
      setSortField(field);
      setSortAscending(true);
    }
  };

  // Filtered stock movements
  const filteredHistory = useMemo(() => {
    const now = currentDate;
    const todayStart = now
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
      : 0;
    const yesterdayStart = todayStart ? todayStart - 24 * 60 * 60 * 1000 : 0;
    const yesterdayEnd = todayStart ? todayStart - 1 : 0;
    const sevenDaysAgo = todayStart ? todayStart - 6 * 24 * 60 * 60 * 1000 : 0;
    const thirtyDaysAgo = todayStart ? todayStart - 29 * 24 * 60 * 60 * 1000 : 0;

    return history
      .filter((record) => {
        const matchesSearch =
          record.ingredientName.toLowerCase().includes(historySearch.toLowerCase()) ||
          record.reason.toLowerCase().includes(historySearch.toLowerCase()) ||
          Boolean(record.notes && record.notes.toLowerCase().includes(historySearch.toLowerCase()));

        const matchesType =
          historyTypeFilter === "ALL" || record.movementType === historyTypeFilter;

        if (!matchesSearch || !matchesType) return false;

        // Date filter
        if (historyDateFilter !== "all") {
          const recTime = new Date(record.createdAt).getTime();
          if (isNaN(recTime)) return true;

          if (historyDateFilter === "today") {
            if (recTime < todayStart || recTime > todayStart + 24 * 60 * 60 * 1000 - 1) {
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
    currentDate,
  ]);

  // Ingredients Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, categoryFilter, statusFilter, pageSize, sortField, sortAscending]);

  const totalPages = Math.max(1, Math.ceil(sortedIngredients.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, sortedIngredients.length);
  const paginatedIngredients = useMemo(() => {
    return sortedIngredients.slice(startIndex, endIndex);
  }, [sortedIngredients, startIndex, endIndex]);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, "...", totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  };

  // Stock Movement History Pagination State
  const [historyPage, setHistoryPage] = useState(1);
  const [historyPageSize, setHistoryPageSize] = useState(10);

  useEffect(() => {
    setHistoryPage(1);
  }, [
    historySearch,
    historyTypeFilter,
    historyDateFilter,
    historyParticularDate,
    historyStartDate,
    historyEndDate,
    historyPageSize,
  ]);

  const historyTotalPages = Math.max(1, Math.ceil(filteredHistory.length / historyPageSize));

  useEffect(() => {
    if (historyPage > historyTotalPages) {
      setHistoryPage(historyTotalPages);
    }
  }, [historyTotalPages, historyPage]);

  const historyStartIndex = (historyPage - 1) * historyPageSize;
  const historyEndIndex = Math.min(historyStartIndex + historyPageSize, filteredHistory.length);
  const paginatedHistory = useMemo(() => {
    return filteredHistory.slice(historyStartIndex, historyEndIndex);
  }, [filteredHistory, historyStartIndex, historyEndIndex]);

  const getHistoryPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (historyTotalPages <= 7) {
      for (let i = 1; i <= historyTotalPages; i++) {
        pages.push(i);
      }
    } else {
      if (historyPage <= 4) {
        pages.push(1, 2, 3, 4, 5, "...", historyTotalPages);
      } else if (historyPage >= historyTotalPages - 3) {
        pages.push(1, "...", historyTotalPages - 4, historyTotalPages - 3, historyTotalPages - 2, historyTotalPages - 1, historyTotalPages);
      } else {
        pages.push(1, "...", historyPage - 1, historyPage, historyPage + 1, "...", historyTotalPages);
      }
    }
    return pages;
  };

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

  const getStatusBadge = (status: StockStatus) => {
    switch (status) {
      case "In Stock":
        return (
          <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 font-medium text-xs">
            <CheckCircle2 size={12} className="mr-1 text-emerald-600 dark:text-emerald-400" />
            In Stock
          </Badge>
        );
      case "Low Stock":
        return (
          <Badge className="bg-amber-50 text-amber-700 hover:bg-amber-50 border-amber-200 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-300 font-medium text-xs">
            <AlertTriangle size={12} className="mr-1 text-amber-600 dark:text-amber-400" />
            Low Stock
          </Badge>
        );
      case "Out of Stock":
        return (
          <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 font-medium text-xs">
            <XCircle size={12} className="mr-1 text-rose-600 dark:text-rose-400" />
            Out of Stock
          </Badge>
        );
    }
  };

  const isFiltered =
    (activeTab === "ingredients" &&
      (searchQuery !== "" || categoryFilter !== "ALL" || statusFilter !== "ALL")) ||
    (activeTab === "history" &&
      (historySearch !== "" ||
        historyTypeFilter !== "ALL" ||
        historyDateFilter !== "all" ||
        historyParticularDate !== "" ||
        historyStartDate !== "" ||
        historyEndDate !== ""));

  return (
    <div className="space-y-5">
      {/* Top Header Buttons: Tabs Switcher & Add Button */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* View Switcher Tabs */}
        <div className="flex items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setActiveTab("ingredients")}
            className={`text-xs font-semibold rounded-lg h-8 px-3.5 transition-all ${
              activeTab === "ingredients"
                ? "bg-[#FF7A00] text-white shadow-xs hover:bg-[#FF7A00] hover:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            <Boxes size={14} className="mr-1.5" />
            Raw Materials ({ingredients.length})
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setActiveTab("history")}
            className={`text-xs font-semibold rounded-lg h-8 px-3.5 transition-all ${
              activeTab === "history"
                ? "bg-[#FF7A00] text-white shadow-xs hover:bg-[#FF7A00] hover:text-white"
                : "text-slate-600 hover:text-slate-900 dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            <History size={14} className="mr-1.5" />
            Stock Movements ({history.length})
          </Button>
        </div>

        {/* Add Ingredient CTA Button */}
        <Button
          type="button"
          onClick={handleOpenAddIngredient}
          className="bg-[#FF7A00] font-semibold text-white shadow-xs hover:bg-[#E66E00] gap-2 h-9"
        >
          <Plus className="h-4 w-4" />
          Add Ingredient
        </Button>
      </div>

      {/* Summary KPI Cards Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Ingredients */}
        <Card className="border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-shadow dark:border-zinc-800 dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total Ingredients
            </CardTitle>
            <div className="rounded-lg bg-orange-50 p-2 text-[#FF7A00] dark:bg-orange-950/60 dark:text-orange-400">
              <Boxes size={18} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{metrics.total}</div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">Total items tracked in inventory</p>
          </CardContent>
        </Card>

        {/* In Stock */}
        <Card className="border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-shadow dark:border-zinc-800 dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              In Stock Items
            </CardTitle>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <CheckCircle2 size={18} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">{metrics.inStock}</div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">Sufficient stock above minimum</p>
          </CardContent>
        </Card>

        {/* Low Stock */}
        <Card className="border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-shadow dark:border-zinc-800 dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Low Stock Alerts
            </CardTitle>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <AlertTriangle size={18} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">{metrics.lowStock}</div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">Reached or below minimum level</p>
          </CardContent>
        </Card>

        {/* Out of Stock */}
        <Card className="border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-shadow dark:border-zinc-800 dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Out of Stock Items
            </CardTitle>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <XCircle size={18} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">{metrics.outOfStock}</div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">Zero units remaining in kitchen</p>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar Card - Exactly styled like Menu Management */}
      <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        {activeTab === "ingredients" ? (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search raw materials..."
                aria-label="Search raw materials"
                className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 pl-9 pr-9 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              />
              {searchQuery && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger
                aria-label="Filter by category"
                className="border-slate-200 bg-white text-slate-800 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              >
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent className="border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-850 dark:text-white">
                <SelectItem value="ALL">All Categories ({ingredients.length})</SelectItem>
                {INVENTORY_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Status Filter */}
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                aria-label="Filter by status"
                className="border-slate-200 bg-white text-slate-800 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
              >
                <SelectValue placeholder="All Stock Status" />
              </SelectTrigger>
              <SelectContent className="border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-850 dark:text-white">
                <SelectItem value="ALL">All Stock Statuses</SelectItem>
                <SelectItem value="In Stock">In Stock ({metrics.inStock})</SelectItem>
                <SelectItem value="Low Stock">Low Stock ({metrics.lowStock})</SelectItem>
                <SelectItem value="Out of Stock">Out of Stock ({metrics.outOfStock})</SelectItem>
              </SelectContent>
            </Select>
          </div>
        ) : (
          /* Movement History Filters */
          <div className="space-y-3">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {/* History Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search movement history..."
                  aria-label="Search movement history"
                  className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 pl-9 pr-9 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
                />
                {historySearch && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setHistorySearch("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              {/* Movement Type */}
              <Select value={historyTypeFilter} onValueChange={setHistoryTypeFilter}>
                <SelectTrigger className="border-slate-200 bg-white text-slate-800 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
                  <SelectValue placeholder="All Movement Types" />
                </SelectTrigger>
                <SelectContent className="border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-850 dark:text-white">
                  <SelectItem value="ALL">All Movement Types</SelectItem>
                  <SelectItem value="Stock In">Stock In (Added)</SelectItem>
                  <SelectItem value="Stock Out">Stock Out (Used / Reduced)</SelectItem>
                </SelectContent>
              </Select>

              {/* Date Filter */}
              <Select value={historyDateFilter} onValueChange={setHistoryDateFilter}>
                <SelectTrigger className="border-slate-200 bg-white text-slate-800 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
                  <SelectValue placeholder="All Dates" />
                </SelectTrigger>
                <SelectContent className="border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-850 dark:text-white">
                  <SelectItem value="all">All Dates</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="yesterday">Yesterday</SelectItem>
                  <SelectItem value="last7days">Last 7 Days</SelectItem>
                  <SelectItem value="last30days">Last 30 Days</SelectItem>
                  <SelectItem value="particular">Particular Date (Single Day)</SelectItem>
                  <SelectItem value="custom">Custom Date Period (Range)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Particular Date Panel */}
            {historyDateFilter === "particular" && (
              <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-800/40">
                <div className="flex items-center gap-2">
                  <Calendar size={15} className="text-[#FF7A00]" />
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    Choose Particular Date:
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Input
                    type="date"
                    value={historyParticularDate}
                    onChange={(e) => setHistoryParticularDate(e.target.value)}
                    className="h-8 w-44 border-slate-200 bg-white text-xs font-medium focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-900"
                  />
                  {historyParticularDate && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setHistoryParticularDate("")}
                      className="h-8 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      Clear
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Custom Range Panel */}
            {historyDateFilter === "custom" && (
              <div className="flex flex-col gap-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-800/40">
                <div className="flex items-center gap-2">
                  <Calendar size={15} className="text-[#FF7A00]" />
                  <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                    Select Date Range:
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 font-medium">
                    <span>From:</span>
                    <Input
                      type="date"
                      value={historyStartDate}
                      onChange={(e) => setHistoryStartDate(e.target.value)}
                      className="h-8 w-38 border-slate-200 bg-white text-xs font-medium focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-900"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 font-medium">
                    <span>To:</span>
                    <Input
                      type="date"
                      value={historyEndDate}
                      onChange={(e) => setHistoryEndDate(e.target.value)}
                      className="h-8 w-38 border-slate-200 bg-white text-xs font-medium focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-900"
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
                      className="h-8 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                    >
                      Clear Period
                    </Button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Toolbar Footer: Item count & active filters badge */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-zinc-400">
            {activeTab === "ingredients" ? (
              <span>
                Showing{" "}
                <span className="font-semibold text-[#FF7A00]">
                  {sortedIngredients.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-slate-900 dark:text-white">
                  {ingredients.length}
                </span>{" "}
                raw materials
              </span>
            ) : (
              <span>
                Showing{" "}
                <span className="font-semibold text-[#FF7A00]">
                  {filteredHistory.length}
                </span>{" "}
                of{" "}
                <span className="font-medium text-slate-900 dark:text-white">
                  {history.length}
                </span>{" "}
                stock movements
              </span>
            )}

            {activeTab === "ingredients" && categoryFilter !== "ALL" && (
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-[#FF7A00] font-medium dark:border-orange-900/60 dark:bg-orange-950/40"
              >
                Category: {categoryFilter}
              </Badge>
            )}

            {activeTab === "ingredients" && statusFilter !== "ALL" && (
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-[#FF7A00] font-medium dark:border-orange-900/60 dark:bg-orange-950/40"
              >
                Status: {statusFilter}
              </Badge>
            )}

            {isFiltered && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-7 text-xs text-[#FF7A00] hover:bg-orange-50 hover:text-[#E66E00] dark:hover:bg-zinc-800 font-semibold"
              >
                <RotateCcw className="mr-1 h-3 w-3" />
                Clear Filters
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Main Table: Matches Menu Management Table Exactly */}
      {activeTab === "ingredients" ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[850px] text-sm">
            <thead className="border-b border-slate-200/80 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-850/60">
              <tr>
                <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                  <button
                    type="button"
                    onClick={() => handleSort("name")}
                    className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                  >
                    Raw Material
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>

                <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                  <button
                    type="button"
                    onClick={() => handleSort("category")}
                    className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                  >
                    Category
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>

                <th className="px-5 py-4 text-right font-semibold text-slate-900 dark:text-white">
                  <button
                    type="button"
                    onClick={() => handleSort("currentStock")}
                    className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                  >
                    Current Stock
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>

                <th className="px-5 py-4 text-center font-semibold text-slate-900 dark:text-white">
                  Unit
                </th>

                <th className="px-5 py-4 text-right font-semibold text-slate-900 dark:text-white">
                  Min Stock Level
                </th>

                <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                  <button
                    type="button"
                    onClick={() => handleSort("status")}
                    className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                  >
                    Status
                    <ArrowUpDown className="h-3.5 w-3.5" />
                  </button>
                </th>

                <th className="px-5 py-4 text-center font-semibold text-slate-900 dark:text-white">
                  Quick Stock
                </th>

                <th className="px-5 py-4 text-center font-semibold text-slate-900 dark:text-white">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {paginatedIngredients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <Layers className="h-8 w-8 text-slate-300 dark:text-zinc-600" />
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        No raw materials found
                      </p>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        {searchQuery || categoryFilter !== "ALL" || statusFilter !== "ALL"
                          ? "Try adjusting your search query or filters."
                          : "Get started by adding raw materials to inventory."}
                      </p>
                      <div className="mt-2 flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          onClick={handleOpenAddIngredient}
                          className="bg-[#FF7A00] text-white hover:bg-[#E66E00] font-semibold"
                        >
                          <Plus className="mr-1.5 h-4 w-4" />
                          Add Ingredient
                        </Button>
                        {isFiltered && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={clearFilters}
                            className="border-slate-200 text-[#FF7A00] hover:bg-orange-50 font-medium dark:border-zinc-700"
                          >
                            Clear Filters
                          </Button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedIngredients.map((item) => (
                  <tr
                    key={item.id}
                    className="transition-colors hover:bg-slate-50/60 dark:hover:bg-zinc-850/50"
                  >
                    {/* Material Name */}
                    <td className="px-5 py-4 font-bold text-slate-900 dark:text-white">
                      <div>{item.name}</div>
                      {item.notes && (
                        <span className="text-xs font-normal text-slate-500 dark:text-zinc-400 block truncate max-w-[220px]">
                          {item.notes}
                        </span>
                      )}
                    </td>

                    {/* Category */}
                    <td className="px-5 py-4">
                      <Badge
                        variant="secondary"
                        className="border-slate-200 bg-slate-100 font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                      >
                        {item.category}
                      </Badge>
                    </td>

                    {/* Current Stock */}
                    <td className="px-5 py-4 text-right font-extrabold text-base">
                      <span
                        className={
                          item.currentStock === 0
                            ? "text-rose-600 dark:text-rose-400"
                            : item.currentStock <= item.minStockLevel
                            ? "text-amber-600 dark:text-amber-400"
                            : "text-emerald-600 dark:text-emerald-400"
                        }
                      >
                        {item.currentStock}
                      </span>
                    </td>

                    {/* Unit */}
                    <td className="px-5 py-4 text-center font-medium text-slate-500 dark:text-zinc-400">
                      {item.unit}
                    </td>

                    {/* Min Stock */}
                    <td className="px-5 py-4 text-right font-medium text-slate-600 dark:text-zinc-400">
                      {item.minStockLevel} {item.unit}
                    </td>

                    {/* Status */}
                    <td className="px-5 py-4 whitespace-nowrap">
                      {getStatusBadge(item.status)}
                    </td>

                    {/* Quick Adjust Buttons */}
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenAddStock(item)}
                          className="h-7 px-2.5 border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 text-xs font-semibold gap-1"
                          title="Add Stock (Stock In)"
                        >
                          <ArrowUpRight size={13} className="text-emerald-600 dark:text-emerald-400" />
                          Add
                        </Button>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenReduceStock(item)}
                          className="h-7 px-2.5 border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300 text-xs font-semibold gap-1"
                          title="Reduce Stock (Stock Out)"
                        >
                          <ArrowDownRight size={13} className="text-rose-600 dark:text-rose-400" />
                          Reduce
                        </Button>
                      </div>
                    </td>

                    {/* Actions: History, Edit, Delete (Menu-Management style icon buttons) */}
                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleOpenIngredientHistory(item)}
                          className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:bg-orange-50 hover:text-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                          title="View Movement History"
                        >
                          <History className="h-4 w-4" />
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleOpenEditIngredient(item)}
                          className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:bg-orange-50 hover:text-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                          title="Edit Ingredient"
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleOpenDeleteConfirm(item)}
                          className="size-8 border-slate-200 bg-white text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-zinc-700 dark:bg-zinc-800 dark:hover:bg-red-950/40"
                          title="Delete Ingredient"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>

          {/* Pagination Bar - Exact Menu Management Style */}
          {sortedIngredients.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/60">
              {/* Left: Summary & Rows per page */}
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-zinc-400">
                <span>
                  Showing <strong className="font-bold text-slate-900 dark:text-white">{startIndex + 1}</strong> to{" "}
                  <strong className="font-bold text-slate-900 dark:text-white">{endIndex}</strong> of{" "}
                  <strong className="font-bold text-slate-900 dark:text-white">{sortedIngredients.length}</strong> items
                </span>

                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3 dark:border-zinc-700">
                  <span className="text-slate-500 dark:text-zinc-400">Rows per page:</span>
                  <Select
                    value={String(pageSize)}
                    onValueChange={(val) => setPageSize(Number(val))}
                  >
                    <SelectTrigger className="h-7 w-[68px] border-slate-200 bg-white text-xs font-bold text-slate-900 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-850 dark:text-white">
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Right: Page navigation buttons */}
              <div className="flex items-center gap-1 self-center sm:self-auto">
                {/* First Page */}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(1)}
                  className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  title="First Page"
                  aria-label="First page"
                >
                  <ChevronsLeft size={15} />
                </Button>

                {/* Previous Page */}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  title="Previous Page"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={15} />
                </Button>

                {/* Page Number Buttons */}
                <div className="hidden items-center gap-1 sm:flex">
                  {getPageNumbers().map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1 text-xs text-slate-400 select-none"
                      >
                        ...
                      </span>
                    ) : (
                      <Button
                        key={`page-${p}`}
                        type="button"
                        variant={currentPage === p ? "default" : "outline"}
                        size="sm"
                        onClick={() => setCurrentPage(Number(p))}
                        className={`size-8 p-0 text-xs font-bold ${
                          currentPage === p
                            ? "bg-[#FF7A00] text-white hover:bg-[#E66E00] shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {p}
                      </Button>
                    )
                  )}
                </div>

                {/* Mobile Page indicator */}
                <span className="px-2 text-xs font-bold text-slate-800 dark:text-white sm:hidden">
                  Page {currentPage} of {totalPages}
                </span>

                {/* Next Page */}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  title="Next Page"
                  aria-label="Next page"
                >
                  <ChevronRight size={15} />
                </Button>

                {/* Last Page */}
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage(totalPages)}
                  className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  title="Last Page"
                  aria-label="Last page"
                >
                  <ChevronsRight size={15} />
                </Button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Stock Movement History Table - Matching Structure */
        <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full min-w-[850px] text-sm">
            <thead className="border-b border-slate-200/80 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-850/60">
              <tr>
                <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                  Date & Time
                </th>
                <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                  Raw Material
                </th>
                <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                  Movement Type
                </th>
                <th className="px-5 py-4 text-right font-semibold text-slate-900 dark:text-white">
                  Quantity
                </th>
                <th className="px-5 py-4 text-center font-semibold text-slate-900 dark:text-white">
                  Previous → New Stock
                </th>
                <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                  Reason
                </th>
                <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                  Notes
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {paginatedHistory.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center">
                    <div className="flex flex-col items-center gap-2">
                      <History className="h-8 w-8 text-slate-300 dark:text-zinc-600" />
                      <p className="font-semibold text-sm text-slate-900 dark:text-white">
                        No stock movements found
                      </p>
                      <p className="text-xs text-slate-500 dark:text-zinc-400">
                        Movements from Add Stock and Reduce Stock will appear here.
                      </p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedHistory.map((record) => {
                  const isStockIn = record.movementType === "Stock In";
                  return (
                    <tr
                      key={record.id}
                      className="transition-colors hover:bg-slate-50/60 dark:hover:bg-zinc-850/50"
                    >
                      <td className="px-5 py-4 whitespace-nowrap text-slate-500 dark:text-zinc-400 text-xs">
                        <div className="flex items-center gap-1.5">
                          <Clock size={13} className="text-slate-400" />
                          <span>{record.date}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {record.ingredientName}
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        {isStockIn ? (
                          <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-300 font-medium text-xs flex w-fit items-center gap-1">
                            <ArrowUpRight size={12} />
                            Stock In
                          </Badge>
                        ) : (
                          <Badge className="bg-rose-50 text-rose-700 hover:bg-rose-50 border-rose-200 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 font-medium text-xs flex w-fit items-center gap-1">
                            <ArrowDownRight size={12} />
                            Stock Out
                          </Badge>
                        )}
                      </td>

                      <td className="px-5 py-4 text-right font-extrabold whitespace-nowrap">
                        <span
                          className={
                            isStockIn
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }
                        >
                          {isStockIn ? "+" : "-"}
                          {record.quantityChanged} {record.unit}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-center whitespace-nowrap text-slate-600 dark:text-zinc-300 font-medium text-xs">
                        <span>{record.previousStock}</span>
                        <span className="mx-1 text-slate-400">→</span>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {record.newStock} {record.unit}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span className="inline-block rounded-md bg-slate-100 dark:bg-zinc-800 px-2.5 py-0.5 text-xs font-medium text-slate-800 dark:text-zinc-200 border border-slate-200 dark:border-zinc-700">
                          {record.reason}
                        </span>
                      </td>

                      <td className="px-5 py-4 text-slate-500 dark:text-zinc-400 max-w-[250px] truncate text-xs">
                        {record.notes || "—"}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {/* History Pagination Bar */}
          {filteredHistory.length > 0 && (
            <div className="flex flex-col gap-3 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/60">
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-zinc-400">
                <span>
                  Showing <strong className="font-bold text-slate-900 dark:text-white">{historyStartIndex + 1}</strong> to{" "}
                  <strong className="font-bold text-slate-900 dark:text-white">{historyEndIndex}</strong> of{" "}
                  <strong className="font-bold text-slate-900 dark:text-white">{filteredHistory.length}</strong> movements
                </span>

                <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3 dark:border-zinc-700">
                  <span className="text-slate-500 dark:text-zinc-400">Rows per page:</span>
                  <Select
                    value={String(historyPageSize)}
                    onValueChange={(val) => setHistoryPageSize(Number(val))}
                  >
                    <SelectTrigger className="h-7 w-[68px] border-slate-200 bg-white text-xs font-bold text-slate-900 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-850 dark:text-white">
                      <SelectItem value="5">5</SelectItem>
                      <SelectItem value="10">10</SelectItem>
                      <SelectItem value="20">20</SelectItem>
                      <SelectItem value="50">50</SelectItem>
                      <SelectItem value="100">100</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center gap-1 self-center sm:self-auto">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={historyPage === 1}
                  onClick={() => setHistoryPage(1)}
                  className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  title="First Page"
                  aria-label="First page"
                >
                  <ChevronsLeft size={15} />
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={historyPage === 1}
                  onClick={() => setHistoryPage((p) => Math.max(1, p - 1))}
                  className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  title="Previous Page"
                  aria-label="Previous page"
                >
                  <ChevronLeft size={15} />
                </Button>

                <div className="hidden items-center gap-1 sm:flex">
                  {getHistoryPageNumbers().map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1 text-xs text-slate-400 select-none"
                      >
                        ...
                      </span>
                    ) : (
                      <Button
                        key={`page-${p}`}
                        type="button"
                        variant={historyPage === p ? "default" : "outline"}
                        size="sm"
                        onClick={() => setHistoryPage(Number(p))}
                        className={`size-8 p-0 text-xs font-bold ${
                          historyPage === p
                            ? "bg-[#FF7A00] text-white hover:bg-[#E66E00] shadow-xs"
                            : "border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                        }`}
                      >
                        {p}
                      </Button>
                    )
                  )}
                </div>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={historyPage === historyTotalPages}
                  onClick={() => setHistoryPage((p) => Math.min(historyTotalPages, p + 1))}
                  className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  title="Next Page"
                  aria-label="Next page"
                >
                  <ChevronRight size={15} />
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={historyPage === historyTotalPages}
                  onClick={() => setHistoryPage(historyTotalPages)}
                  className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  title="Last Page"
                  aria-label="Last page"
                >
                  <ChevronsRight size={15} />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Add / Edit Ingredient Modal */}
      <IngredientDialog
        open={ingredientDialogOpen}
        onOpenChange={setIngredientDialogOpen}
        itemToEdit={itemToEdit}
      />

      {/* Add / Reduce Stock Modal */}
      <StockAdjustmentDialog
        open={adjustmentDialogOpen}
        onOpenChange={setAdjustmentDialogOpen}
        mode={adjustmentMode}
        ingredient={selectedIngredient}
      />

      {/* Single Ingredient Movement History Modal */}
      <StockHistoryModal
        open={historyModalOpen}
        onOpenChange={setHistoryModalOpen}
        ingredient={historyIngredient}
      />

      {/* Delete Confirmation Alert Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="border-slate-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-base font-bold text-rose-600 dark:text-rose-400">
              Delete Ingredient?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-600 dark:text-zinc-400">
              Are you sure you want to delete{" "}
              <span className="font-bold text-slate-900 dark:text-white">
                {itemToDelete?.name}
              </span>
              ? This raw material will be removed from your active inventory tracking.
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-slate-200 text-slate-700 dark:border-zinc-700 dark:text-zinc-300">
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
