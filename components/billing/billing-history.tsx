"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Search,
  RotateCcw,
  Calendar,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  XCircle,
  Layers,
  Printer,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowUpDown,
  X,
  ReceiptText,
  IndianRupee,
  CreditCard,
  Banknote,
} from "lucide-react";

import { useBillingStore } from "@/stores/billing.store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BillDetailModal } from "@/components/billing/bill-detail-modal";
import { BillReceipt, type CompletedBill } from "@/components/billing/bill-receipt";
import type {
  CompletedBillRecord,
  DateFilterOption,
} from "@/features/billing/bill.types";

type SortField =
  | "billNumber"
  | "createdAt"
  | "items"
  | "paymentMethod"
  | "status"
  | "total";

export function BillingHistory() {
  const bills = useBillingStore((state) => state.bills);
  const billsLoaded = useBillingStore((state) => state.billsLoaded);
  const loadBills = useBillingStore((state) => state.loadBills);

  // Filter states
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilterOption>("all");
  const [particularDate, setParticularDate] = useState<string>("");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Sorting states (default: newest createdAt first)
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortAscending, setSortAscending] = useState(false);

  // Modal states
  const [selectedBill, setSelectedBill] = useState<CompletedBillRecord | null>(
    null
  );
  const [detailOpen, setDetailOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptBill, setReceiptBill] = useState<CompletedBill | null>(null);
  const [currentDate, setCurrentDate] = useState<Date | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    setCurrentDate(new Date());
    if (!billsLoaded) {
      loadBills();
    }
  }, [billsLoaded, loadBills]);

  // Aggregate metrics of ALL bills (for top overview KPI cards)
  const globalMetrics = useMemo(() => {
    const totalCount = bills.length;
    const totalSales = bills.reduce(
      (sum, b) => sum + (b.status === "Paid" ? b.total : 0),
      0
    );
    const paidCount = bills.filter((b) => b.status === "Paid").length;
    const pendingCount = bills.filter((b) => b.status === "Pending").length;
    const cancelledCount = bills.filter((b) => b.status === "Cancelled").length;

    return { totalCount, totalSales, paidCount, pendingCount, cancelledCount };
  }, [bills]);

  // Combined filtering logic
  const filteredBills = useMemo(() => {
    if (!currentDate) return bills;

    const now = currentDate;
    const todayStart = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    ).getTime();
    const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
    const yesterdayEnd = todayStart - 1;
    const sevenDaysAgo = todayStart - 6 * 24 * 60 * 60 * 1000;
    const thirtyDaysAgo = todayStart - 29 * 24 * 60 * 60 * 1000;

    return bills.filter((bill) => {
      // 1. Search filter (bill number or customer)
      if (searchTerm.trim() !== "") {
        const query = searchTerm.trim().toLowerCase();
        if (!bill.billNumber.toLowerCase().includes(query)) {
          return false;
        }
      }

      // 2. Date filter
      if (dateFilter !== "all") {
        const billTime = new Date(bill.createdAt).getTime();
        if (isNaN(billTime)) return false;

        if (dateFilter === "today") {
          if (
            billTime < todayStart ||
            billTime > todayStart + 24 * 60 * 60 * 1000 - 1
          ) {
            return false;
          }
        } else if (dateFilter === "yesterday") {
          if (billTime < yesterdayStart || billTime > yesterdayEnd) {
            return false;
          }
        } else if (dateFilter === "last7days") {
          if (billTime < sevenDaysAgo) {
            return false;
          }
        } else if (dateFilter === "last30days") {
          if (billTime < thirtyDaysAgo) {
            return false;
          }
        } else if (dateFilter === "particular") {
          if (particularDate) {
            const [y, m, d] = particularDate.split("-").map(Number);
            const startOfDay = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
            const endOfDay = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
            if (billTime < startOfDay || billTime > endOfDay) {
              return false;
            }
          }
        } else if (dateFilter === "custom") {
          if (customStartDate) {
            const [sy, sm, sd] = customStartDate.split("-").map(Number);
            const startRange = new Date(sy, sm - 1, sd, 0, 0, 0, 0).getTime();
            if (billTime < startRange) {
              return false;
            }
          }
          if (customEndDate) {
            const [ey, em, ed] = customEndDate.split("-").map(Number);
            const endRange = new Date(ey, em - 1, ed, 23, 59, 59, 999).getTime();
            if (billTime > endRange) {
              return false;
            }
          }
        }
      }

      // 3. Payment method filter
      if (paymentFilter !== "all") {
        if (bill.paymentMethod.toLowerCase() !== paymentFilter.toLowerCase()) {
          return false;
        }
      }

      // 4. Status filter
      if (statusFilter !== "all") {
        if (bill.status.toLowerCase() !== statusFilter.toLowerCase()) {
          return false;
        }
      }

      return true;
    });
  }, [
    bills,
    searchTerm,
    dateFilter,
    particularDate,
    customStartDate,
    customEndDate,
    paymentFilter,
    statusFilter,
    currentDate,
  ]);

  // Sorted bills based on sortField & sortAscending
  const sortedBills = useMemo(() => {
    return [...filteredBills].sort((a, b) => {
      let comparison = 0;
      if (sortField === "billNumber") {
        comparison = a.billNumber.localeCompare(b.billNumber, undefined, {
          numeric: true,
        });
      } else if (sortField === "createdAt") {
        comparison =
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortField === "items") {
        const qtyA = a.items.reduce((sum, i) => sum + i.quantity, 0);
        const qtyB = b.items.reduce((sum, i) => sum + i.quantity, 0);
        comparison = qtyA - qtyB;
      } else if (sortField === "paymentMethod") {
        comparison = a.paymentMethod.localeCompare(b.paymentMethod);
      } else if (sortField === "status") {
        comparison = a.status.localeCompare(b.status);
      } else if (sortField === "total") {
        comparison = a.total - b.total;
      }
      return sortAscending ? comparison : -comparison;
    });
  }, [filteredBills, sortField, sortAscending]);

  // Aggregate metrics of currently filtered results
  const filteredMetrics = useMemo(() => {
    const totalCount = filteredBills.length;
    const totalSales = filteredBills.reduce(
      (sum, b) => sum + (b.status === "Paid" ? b.total : 0),
      0
    );
    const paidCount = filteredBills.filter((b) => b.status === "Paid").length;
    const pendingCount = filteredBills.filter(
      (b) => b.status === "Pending"
    ).length;
    const cancelledCount = filteredBills.filter(
      (b) => b.status === "Cancelled"
    ).length;

    return { totalCount, totalSales, paidCount, pendingCount, cancelledCount };
  }, [filteredBills]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAscending((prev) => !prev);
    } else {
      setSortField(field);
      // For date and total, default new sort to descending; for text fields default ascending
      setSortAscending(field === "billNumber" || field === "paymentMethod" || field === "status");
    }
  };

  const handleClearFilters = () => {
    setSearchTerm("");
    setDateFilter("all");
    setParticularDate("");
    setCustomStartDate("");
    setCustomEndDate("");
    setPaymentFilter("all");
    setStatusFilter("all");
    setCurrentPage(1);
  };

  // Reset to first page whenever search/filters or pageSize changes
  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    dateFilter,
    particularDate,
    customStartDate,
    customEndDate,
    paymentFilter,
    statusFilter,
    pageSize,
  ]);

  const totalPages = Math.max(1, Math.ceil(sortedBills.length / pageSize));

  // Automatically adjust if currentPage is out of bounds
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, sortedBills.length);
  const paginatedBills = useMemo(() => {
    return sortedBills.slice(startIndex, endIndex);
  }, [sortedBills, startIndex, endIndex]);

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
        pages.push(
          1,
          "...",
          totalPages - 4,
          totalPages - 3,
          totalPages - 2,
          totalPages - 1,
          totalPages
        );
      } else {
        pages.push(
          1,
          "...",
          currentPage - 1,
          currentPage,
          currentPage + 1,
          "...",
          totalPages
        );
      }
    }
    return pages;
  };

  const handleViewBill = (bill: CompletedBillRecord) => {
    setSelectedBill(bill);
    setDetailOpen(true);
  };

  const handlePrintReceipt = (billRecord: CompletedBillRecord) => {
    const formatted: CompletedBill = {
      billNumber: billRecord.billNumber,
      date: billRecord.date,
      items: billRecord.items.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
      })),
      total: billRecord.total,
      paymentMethod: billRecord.paymentDetails || billRecord.paymentMethod,
    };
    setReceiptBill(formatted);
    setReceiptOpen(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Paid":
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-400 font-semibold inline-flex items-center gap-1">
            <CheckCircle2 size={12} className="text-emerald-600 dark:text-emerald-400" />
            Paid
          </Badge>
        );
      case "Pending":
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400 font-semibold inline-flex items-center gap-1">
            <Clock size={12} className="text-amber-600 dark:text-amber-400" />
            Pending
          </Badge>
        );
      case "Cancelled":
        return (
          <Badge className="bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400 font-semibold inline-flex items-center gap-1">
            <XCircle size={12} className="text-rose-600 dark:text-rose-400" />
            Cancelled
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="dark:border-zinc-700 dark:text-zinc-300">
            {status}
          </Badge>
        );
    }
  };

  const isFiltered =
    searchTerm !== "" ||
    dateFilter !== "all" ||
    particularDate !== "" ||
    customStartDate !== "" ||
    customEndDate !== "" ||
    paymentFilter !== "all" ||
    statusFilter !== "all";

  return (
    <div className="space-y-5">
      {/* KPI Summary Cards Grid - Matches Inventory & Menu Management style */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Total Bills */}
        <Card className="border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-shadow dark:border-zinc-800 dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total Invoices
            </CardTitle>
            <div className="rounded-lg bg-orange-50 p-2 text-[#FF7A00] dark:bg-orange-950/60 dark:text-orange-400">
              <ReceiptText size={18} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
              {globalMetrics.totalCount}
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              All processed orders in history
            </p>
          </CardContent>
        </Card>

        {/* Total Revenue */}
        <Card className="border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-shadow dark:border-zinc-800 dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Total Sales Volume
            </CardTitle>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
              <IndianRupee size={18} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
              ₹{globalMetrics.totalSales.toFixed(2)}
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Collected from {globalMetrics.paidCount} paid orders
            </p>
          </CardContent>
        </Card>

        {/* Pending Settlements */}
        <Card className="border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-shadow dark:border-zinc-800 dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Pending Settlements
            </CardTitle>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
              <Clock size={18} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
              {globalMetrics.pendingCount}
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Awaiting payment or counter confirmation
            </p>
          </CardContent>
        </Card>

        {/* Cancelled Bills */}
        <Card className="border-slate-200/80 bg-white shadow-xs hover:shadow-md transition-shadow dark:border-zinc-800 dark:bg-zinc-900">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
              Cancelled / Void
            </CardTitle>
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <XCircle size={18} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400">
              {globalMetrics.cancelledCount}
            </div>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Cancelled bills excluded from sales
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filter and Search Bar Card - Exactly styled like Menu & Inventory Management */}
      <div className="space-y-4 rounded-xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              id="search-bill"
              type="text"
              placeholder="Search bill number (e.g. BILL-1004)..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              aria-label="Search bill number"
              className="border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 pl-9 pr-9 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Date Filter */}
          <Select
            value={dateFilter}
            onValueChange={(val) => setDateFilter(val as DateFilterOption)}
          >
            <SelectTrigger
              id="date-filter"
              aria-label="Filter by date period"
              className="border-slate-200 bg-white text-slate-800 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <SelectValue placeholder="Date Range" />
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

          {/* Payment Method Filter */}
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger
              id="payment-filter"
              aria-label="Filter by payment method"
              className="border-slate-200 bg-white text-slate-800 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <SelectValue placeholder="Payment Method" />
            </SelectTrigger>
            <SelectContent className="border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-850 dark:text-white">
              <SelectItem value="all">All Payment Methods</SelectItem>
              <SelectItem value="cash">Cash Only</SelectItem>
              <SelectItem value="upi">UPI / QR Code</SelectItem>
              <SelectItem value="card">Card Payment</SelectItem>
              <SelectItem value="split">Cash + UPI (Split)</SelectItem>
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger
              id="status-filter"
              aria-label="Filter by status"
              className="border-slate-200 bg-white text-slate-800 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white"
            >
              <SelectValue placeholder="Payment Status" />
            </SelectTrigger>
            <SelectContent className="border-slate-200 bg-white dark:border-zinc-700 dark:bg-zinc-850 dark:text-white">
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Particular Date Input Panel */}
        {dateFilter === "particular" && (
          <div className="flex flex-col gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-850/50 animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <Calendar size={15} className="text-[#FF7A00]" />
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                Choose Specific Calendar Date:
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Input
                type="date"
                value={particularDate}
                onChange={(e) => setParticularDate(e.target.value)}
                className="h-8 w-44 border-slate-200 bg-white text-xs font-medium focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-900"
              />
              {particularDate && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setParticularDate("")}
                  className="h-8 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                >
                  Clear Date
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Custom Date Range Panel */}
        {dateFilter === "custom" && (
          <div className="flex flex-col gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-850/50 animate-in fade-in duration-150">
            <div className="flex items-center gap-2">
              <Calendar size={15} className="text-[#FF7A00]" />
              <span className="text-xs font-bold text-slate-800 dark:text-zinc-200">
                Select Date Period / Range:
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 font-medium">
                <span>From:</span>
                <Input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="h-8 w-38 border-slate-200 bg-white text-xs font-medium focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-zinc-400 font-medium">
                <span>To:</span>
                <Input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="h-8 w-38 border-slate-200 bg-white text-xs font-medium focus-visible:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-900"
                />
              </div>
              {(customStartDate || customEndDate) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setCustomStartDate("");
                    setCustomEndDate("");
                  }}
                  className="h-8 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                >
                  Clear Period
                </Button>
              )}
            </div>
          </div>
        )}

        {/* Toolbar Footer: Filtered Summary & Reset Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-zinc-800">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-zinc-400">
            <span>
              Showing{" "}
              <span className="font-semibold text-[#FF7A00]">
                {filteredBills.length}
              </span>{" "}
              of{" "}
              <span className="font-medium text-slate-900 dark:text-white">
                {bills.length}
              </span>{" "}
              bills
            </span>

            {dateFilter === "particular" && particularDate && (
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-[#FF7A00] font-medium dark:border-orange-900/60 dark:bg-orange-950/40"
              >
                Date: {particularDate}
              </Badge>
            )}

            {dateFilter === "custom" && (customStartDate || customEndDate) && (
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-[#FF7A00] font-medium dark:border-orange-900/60 dark:bg-orange-950/40"
              >
                Period: {customStartDate || "Start"} → {customEndDate || "End"}
              </Badge>
            )}

            {paymentFilter !== "all" && (
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-[#FF7A00] font-medium dark:border-orange-900/60 dark:bg-orange-950/40 capitalize"
              >
                Method: {paymentFilter}
              </Badge>
            )}

            {statusFilter !== "all" && (
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-[#FF7A00] font-medium dark:border-orange-900/60 dark:bg-orange-950/40 capitalize"
              >
                Status: {statusFilter}
              </Badge>
            )}

            {isFiltered && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-7 text-xs text-[#FF7A00] hover:bg-orange-50 hover:text-[#E66E00] dark:hover:bg-zinc-800 font-semibold"
              >
                <RotateCcw className="mr-1 h-3 w-3" />
                Clear Filters
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
            <span className="text-slate-800 dark:text-zinc-200">
              Paid Sales:{" "}
              <strong className="text-slate-900 dark:text-white font-extrabold">
                ₹{filteredMetrics.totalSales.toFixed(2)}
              </strong>{" "}
              ({filteredMetrics.paidCount})
            </span>
            {filteredMetrics.pendingCount > 0 && (
              <span className="text-amber-600 dark:text-amber-400">
                Pending: {filteredMetrics.pendingCount}
              </span>
            )}
            {filteredMetrics.cancelledCount > 0 && (
              <span className="text-rose-600 dark:text-rose-400">
                Cancelled: {filteredMetrics.cancelledCount}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Main Table: Matches Menu & Inventory Management Table Structure Exactly */}
      <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full min-w-[850px] text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-850/60">
            <tr>
              <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("billNumber")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Bill Number
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </th>

              <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("createdAt")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Date & Time
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </th>

              <th className="px-5 py-4 text-center font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("items")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Items Qty
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </th>

              <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("paymentMethod")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Payment Method
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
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

              <th className="px-5 py-4 text-right font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("total")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Total Amount
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </th>

              <th className="px-5 py-4 text-center font-semibold text-slate-900 dark:text-white">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-800 dark:divide-zinc-800 dark:text-zinc-200">
            {paginatedBills.length > 0 ? (
              paginatedBills.map((bill) => {
                const totalQty = bill.items.reduce(
                  (sum, item) => sum + item.quantity,
                  0
                );
                return (
                  <tr
                    key={bill.billNumber}
                    className="hover:bg-slate-50/70 transition-colors dark:hover:bg-zinc-850/50"
                  >
                    <td className="px-5 py-4 font-bold text-slate-900 dark:text-white">
                      {bill.billNumber}
                    </td>

                    <td className="px-5 py-4 text-slate-600 dark:text-zinc-400 whitespace-nowrap text-xs">
                      {bill.date}
                    </td>

                    <td className="px-5 py-4 text-center font-medium">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 dark:bg-zinc-800 dark:text-zinc-300">
                        {totalQty} {totalQty === 1 ? "item" : "items"}
                      </span>
                    </td>

                    <td className="px-5 py-4 capitalize font-medium">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2.5 py-1 text-xs text-slate-700 border border-slate-200 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300">
                        {bill.paymentMethod.toLowerCase() === "cash" && (
                          <Banknote size={13} className="text-emerald-600" />
                        )}
                        {bill.paymentMethod.toLowerCase() === "card" && (
                          <CreditCard size={13} className="text-blue-600" />
                        )}
                        {bill.paymentMethod.toLowerCase() === "upi" && (
                          <span className="text-[10px] font-bold text-purple-600">UPI</span>
                        )}
                        {bill.paymentMethod}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      {getStatusBadge(bill.status)}
                    </td>

                    <td className="px-5 py-4 text-right font-extrabold text-slate-900 dark:text-white text-base">
                      ₹{bill.total.toFixed(2)}
                    </td>

                    <td className="px-5 py-4 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handleViewBill(bill)}
                          className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:bg-orange-50 hover:text-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                          title="View Bill Details"
                        >
                          <Eye className="h-4 w-4" />
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => handlePrintReceipt(bill)}
                          className="size-8 border-slate-200 bg-white text-slate-600 hover:border-orange-300 hover:bg-orange-50 hover:text-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                          title="Print Receipt"
                        >
                          <Printer className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={7} className="px-5 py-12 text-center text-slate-500 dark:text-zinc-400">
                  <div className="flex flex-col items-center gap-2">
                    <Layers size={36} className="text-slate-300 dark:text-zinc-700" />
                    <p className="font-semibold text-sm text-slate-700 dark:text-zinc-300">
                      No matching bills found
                    </p>
                    <p className="text-xs text-slate-500 dark:text-zinc-400">
                      {isFiltered
                        ? "Try adjusting or clearing your search and filter options."
                        : "No billing records have been created yet."}
                    </p>
                    {isFiltered && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleClearFilters}
                        className="mt-2 text-xs border-orange-200 text-[#FF7A00] hover:bg-orange-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
                      >
                        Reset Filters
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Pagination Bar - Exact Menu & Inventory Management Style */}
        {sortedBills.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/60">
            {/* Left: Summary & Rows per page */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-zinc-400">
              <span>
                Showing{" "}
                <strong className="font-bold text-slate-900 dark:text-white">
                  {startIndex + 1}
                </strong>{" "}
                to{" "}
                <strong className="font-bold text-slate-900 dark:text-white">
                  {endIndex}
                </strong>{" "}
                of{" "}
                <strong className="font-bold text-slate-900 dark:text-white">
                  {sortedBills.length}
                </strong>{" "}
                bills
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
              <span className="px-2 text-xs font-bold text-slate-800 sm:hidden dark:text-zinc-200">
                Page {currentPage} of {totalPages}
              </span>

              {/* Next Page */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setCurrentPage((p) => Math.min(totalPages, p + 1))
                }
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

      {/* Bill Details Modal */}
      <BillDetailModal
        open={detailOpen}
        onOpenChange={setDetailOpen}
        bill={selectedBill}
        onPrint={handlePrintReceipt}
      />

      {/* Receipt Modal for Printing */}
      {receiptBill !== null && (
        <BillReceipt
          open={receiptOpen}
          onOpenChange={setReceiptOpen}
          bill={receiptBill}
        />
      )}
    </div>
  );
}
