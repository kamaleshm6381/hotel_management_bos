"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  Search,
  RotateCcw,
  Calendar,
  Eye,
  Clock,
  Layers,
  Printer,
  X,
  ReceiptText,
  IndianRupee,
  XCircle,
  Plus,
} from "lucide-react";

import { usePermission } from "@/hooks/use-permission";
import { useBillingStore } from "@/stores/billing.store";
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
import { BillDetailModal } from "@/components/billing/bill-detail-modal";
import {
  BillReceipt,
  type CompletedBill,
} from "@/components/billing/bill-receipt";
import type {
  CompletedBillRecord,
  DateFilterOption,
} from "@/features/billing/bill.types";
import {
  formatBillDateTime,
  formatINR,
  formatPaymentMethodBadgeLabel,
} from "@/features/billing/bill-formatters";
import { cn } from "@/lib/utils";

type SortField =
  | "billNumber"
  | "createdAt"
  | "items"
  | "paymentMethod"
  | "status"
  | "total";

const emptySubscribe = () => () => {};
const BILL_NUMBER_TOOLTIP_THRESHOLD = 14;

export function BillingHistory() {
  const bills = useBillingStore((state) => state.bills);
  const billsLoaded = useBillingStore((state) => state.billsLoaded);
  const loadBills = useBillingStore((state) => state.loadBills);
  const canPrintHistory = usePermission("history.print");

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [dateFilter, setDateFilter] = useState<DateFilterOption>("all");
  const [particularDate, setParticularDate] = useState<string>("");
  const [customStartDate, setCustomStartDate] = useState<string>("");
  const [customEndDate, setCustomEndDate] = useState<string>("");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Sorting
  const [sortField, setSortField] = useState<SortField>("createdAt");
  const [sortAscending, setSortAscending] = useState(false);

  // Modals
  const [selectedBill, setSelectedBill] =
    useState<CompletedBillRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptBill, setReceiptBill] = useState<CompletedBill | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  useEffect(() => {
    if (!billsLoaded) {
      loadBills();
    }
  }, [billsLoaded, loadBills]);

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

  const filteredBills = useMemo(() => {
    if (!isClient) return bills;

    const now = new Date();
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
      if (searchTerm.trim() !== "") {
        const query = searchTerm.trim().toLowerCase();
        if (!bill.billNumber.toLowerCase().includes(query)) {
          return false;
        }
      }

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
            const endRange = new Date(
              ey,
              em - 1,
              ed,
              23,
              59,
              59,
              999
            ).getTime();
            if (billTime > endRange) {
              return false;
            }
          }
        }
      }

      if (paymentFilter !== "all") {
        if (bill.paymentMethod.toLowerCase() !== paymentFilter.toLowerCase()) {
          return false;
        }
      }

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
    isClient,
  ]);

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
    setCurrentPage(1);
    if (sortField === field) {
      setSortAscending((prev) => !prev);
    } else {
      setSortField(field);
      setSortAscending(
        field === "billNumber" ||
          field === "paymentMethod" ||
          field === "status"
      );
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

  const totalPages = Math.max(1, Math.ceil(sortedBills.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedBills = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return sortedBills.slice(startIndex, startIndex + pageSize);
  }, [sortedBills, safeCurrentPage, pageSize]);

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
      subtotal: billRecord.subtotal,
      tax: billRecord.tax,
      taxRate: billRecord.taxRate,
      total: billRecord.total,
      paymentMethod: billRecord.paymentDetails || billRecord.paymentMethod,
    };
    setDetailOpen(false);
    setReceiptBill(formatted);
    setReceiptOpen(true);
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
    <TooltipProvider>
      <div className="space-y-4 sm:space-y-5">
        {/* Page Header */}
        <PageHeader
          title="Bill History"
          description="Search invoices, filter by payment method or date period, view ordered items, and reprint receipts."
          icon={<ReceiptText size={19} />}
          className="pb-3.5"
          actions={
            <Button
              asChild
              className="h-9 gap-1.5 bg-[#A11D20] px-3.5 font-semibold text-white shadow-xs transition-colors duration-150 hover:bg-[#7A1216] focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
            >
              <Link href="/">
                <Plus size={16} />
                <span>New Counter Bill</span>
              </Link>
            </Button>
          }
        />

        {/* KPI Summary Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Invoices"
            value={globalMetrics.totalCount}
            subtitle="All processed orders in history"
            icon={ReceiptText}
            tone="neutral"
          />
          <StatCard
            title="Total Sales Volume"
            value={formatINR(globalMetrics.totalSales)}
            subtitle={`Collected from ${globalMetrics.paidCount} paid orders`}
            icon={IndianRupee}
            tone="success"
          />
          <StatCard
            title="Pending Settlements"
            value={globalMetrics.pendingCount}
            subtitle="Awaiting payment confirmation"
            icon={Clock}
            tone="warning"
          />
          <StatCard
            title="Cancelled / Void"
            value={globalMetrics.cancelledCount}
            subtitle="Excluded from revenue calculations"
            icon={XCircle}
            tone="danger"
          />
        </div>

        {/* Filter and Search Toolbar Card */}
        <div className="stat-card-erp space-y-3.5 p-3.5 sm:p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="group relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-150 group-focus-within:text-[#A11D20] motion-reduce:transition-none dark:group-focus-within:text-red-400" />
              <Input
                id="search-bill"
                type="text"
                placeholder="Search by bill number (e.g. BILL-1004)"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setCurrentPage(1);
                }}
                aria-label="Search bill number"
                className="h-10 bg-white pl-9 pr-9 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#141619]"
              />
              {searchTerm && (
                <button
                  type="button"
                  aria-label="Clear search"
                  title="Clear search"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(1);
                  }}
                  className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:hover:bg-[#252A30] dark:hover:text-slate-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <Select
              value={dateFilter}
              onValueChange={(val) => {
                setDateFilter(val as DateFilterOption);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger
                id="date-filter"
                aria-label="Filter by date period"
                className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              >
                <SelectValue placeholder="Date Range" />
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
                <SelectItem value="custom">Custom Date Period (Range)</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={paymentFilter}
              onValueChange={(val) => {
                setPaymentFilter(val);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger
                id="payment-filter"
                aria-label="Filter by payment method"
                className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              >
                <SelectValue placeholder="Payment Method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Payment Methods</SelectItem>
                <SelectItem value="cash">Cash Only</SelectItem>
                <SelectItem value="upi">UPI / QR Code</SelectItem>
                <SelectItem value="card">Card Payment</SelectItem>
                <SelectItem value="split">Cash + UPI (Split)</SelectItem>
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
                id="status-filter"
                aria-label="Filter by status"
                className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              >
                <SelectValue placeholder="Payment Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {dateFilter === "particular" && (
            <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
              <div className="flex items-center gap-2">
                <Calendar
                  size={15}
                  className="shrink-0 text-[#A11D20] dark:text-red-400"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Choose Specific Calendar Date:
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Input
                  type="date"
                  value={particularDate}
                  onChange={(e) => {
                    setParticularDate(e.target.value);
                    setCurrentPage(1);
                  }}
                  aria-label="Choose specific calendar date"
                  className="h-9 w-full bg-white text-xs focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 sm:w-44 dark:bg-[#1E2226]"
                />
                {particularDate && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setParticularDate("");
                      setCurrentPage(1);
                    }}
                    className="h-8 px-2.5 text-xs font-semibold text-[#A11D20] hover:bg-red-50 focus-visible:ring-[#A11D20] dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    Clear Date
                  </Button>
                )}
              </div>
            </div>
          )}

          {dateFilter === "custom" && (
            <div className="flex flex-col gap-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
              <div className="flex items-center gap-2">
                <Calendar
                  size={15}
                  className="shrink-0 text-[#A11D20] dark:text-red-400"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Select Date Period / Range:
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  <span>From:</span>
                  <Input
                    type="date"
                    value={customStartDate}
                    onChange={(e) => {
                      setCustomStartDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    aria-label="Filter start date"
                    className="h-9 w-40 bg-white text-xs focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#1E2226]"
                  />
                </div>
                <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                  <span>To:</span>
                  <Input
                    type="date"
                    value={customEndDate}
                    onChange={(e) => {
                      setCustomEndDate(e.target.value);
                      setCurrentPage(1);
                    }}
                    aria-label="Filter end date"
                    className="h-9 w-40 bg-white text-xs focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#1E2226]"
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
                      setCurrentPage(1);
                    }}
                    className="h-8 px-2.5 text-xs font-semibold text-[#A11D20] hover:bg-red-50 focus-visible:ring-[#A11D20] dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    Clear Period
                  </Button>
                )}
              </div>
            </div>
          )}

          {/* Toolbar Footer */}
          <div className="flex flex-col gap-2.5 border-t border-slate-100 pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-[#343A40]">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              <span>
                Showing{" "}
                <span className="font-bold text-[#A11D20] financial-value dark:text-red-400">
                  {filteredBills.length}
                </span>{" "}
                of{" "}
                <span className="font-semibold text-slate-900 financial-value dark:text-white">
                  {bills.length}
                </span>{" "}
                bills
              </span>

              {dateFilter === "particular" && particularDate && (
                <Badge variant="brand">Date: {particularDate}</Badge>
              )}

              {dateFilter === "custom" && (customStartDate || customEndDate) && (
                <Badge variant="brand">
                  Period: {customStartDate || "Start"} →{" "}
                  {customEndDate || "End"}
                </Badge>
              )}

              {paymentFilter !== "all" && (
                <Badge variant="brand" className="capitalize">
                  Method: {paymentFilter}
                </Badge>
              )}

              {statusFilter !== "all" && (
                <Badge variant="brand" className="capitalize">
                  Status: {statusFilter}
                </Badge>
              )}

              {isFiltered && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearFilters}
                  className="h-7 gap-1 px-2 text-xs font-semibold text-[#A11D20] transition-colors duration-150 hover:bg-red-50 focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear Filters
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs financial-value">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200/80 bg-emerald-50/75 px-2.5 py-1 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/35 dark:text-emerald-300">
                <span
                  className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  aria-hidden="true"
                />
                <span className="font-medium">Paid Sales:</span>
                <strong className="font-bold">
                  {formatINR(filteredMetrics.totalSales)}
                </strong>
                <span className="text-emerald-700/85 dark:text-emerald-300/80">
                  ({filteredMetrics.paidCount})
                </span>
              </span>

              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-medium",
                  filteredMetrics.pendingCount > 0
                    ? "border-amber-200/80 bg-amber-50/75 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-300"
                    : "border-slate-200 bg-slate-50 text-slate-600 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    filteredMetrics.pendingCount > 0
                      ? "bg-amber-500"
                      : "bg-slate-400"
                  )}
                  aria-hidden="true"
                />
                <span>Pending:</span>
                <strong className="font-semibold">
                  {filteredMetrics.pendingCount}
                </strong>
              </span>

              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-medium",
                  filteredMetrics.cancelledCount > 0
                    ? "border-red-200/80 bg-red-50/75 text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300"
                    : "border-slate-200 bg-slate-50 text-slate-600 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300"
                )}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    filteredMetrics.cancelledCount > 0
                      ? "bg-red-500"
                      : "bg-slate-400"
                  )}
                  aria-hidden="true"
                />
                <span>Cancelled:</span>
                <strong className="font-semibold">
                  {filteredMetrics.cancelledCount}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Main Bills Table */}
        <DataTableContainer>
          <TableScrollWrapper>
            <ErpTable className="min-w-[900px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
              <thead>
                <tr>
                  <th>
                    <TableSortHeader
                      label="Bill Number"
                      active={sortField === "billNumber"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("billNumber")}
                    />
                  </th>
                  <th>
                    <TableSortHeader
                      label="Date & Time"
                      active={sortField === "createdAt"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("createdAt")}
                    />
                  </th>
                  <th className="text-center">
                    <TableSortHeader
                      label="Items Quantity"
                      align="center"
                      active={sortField === "items"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("items")}
                    />
                  </th>
                  <th>
                    <TableSortHeader
                      label="Payment Method"
                      active={sortField === "paymentMethod"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("paymentMethod")}
                    />
                  </th>
                  <th>
                    <TableSortHeader
                      label="Status"
                      active={sortField === "status"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("status")}
                    />
                  </th>
                  <th className="text-right">
                    <TableSortHeader
                      label="Total Amount"
                      align="right"
                      active={sortField === "total"}
                      direction={sortAscending ? "asc" : "desc"}
                      onClick={() => handleSort("total")}
                    />
                  </th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>

              <tbody>
                {paginatedBills.length > 0 ? (
                  paginatedBills.map((bill) => {
                    const totalQty = bill.items.reduce(
                      (sum, item) => sum + item.quantity,
                      0
                    );
                    const dateInfo = formatBillDateTime(
                      bill.createdAt,
                      bill.date
                    );
                    const billNumberSpan = (
                      <span
                        title={bill.billNumber}
                        className="inline-block max-w-[160px] truncate align-middle font-semibold tracking-tight text-slate-900 financial-value dark:text-white"
                      >
                        {bill.billNumber}
                      </span>
                    );

                    return (
                      <tr
                        key={bill.billNumber}
                        className="even:bg-slate-50/55 transition-colors duration-150 motion-reduce:transition-none dark:even:bg-white/[0.02]"
                      >
                        <td>
                          {bill.billNumber.length >
                          BILL_NUMBER_TOOLTIP_THRESHOLD ? (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                {billNumberSpan}
                              </TooltipTrigger>
                              <TooltipContent className="financial-value">
                                {bill.billNumber}
                              </TooltipContent>
                            </Tooltip>
                          ) : (
                            billNumberSpan
                          )}
                        </td>

                        <td>
                          <div
                            title={dateInfo.rawLabel}
                            className="flex flex-col leading-tight whitespace-nowrap financial-value"
                          >
                            <span className="text-[13px] font-medium text-slate-800 dark:text-slate-100">
                              {dateInfo.dateLabel}
                            </span>
                            {dateInfo.timeLabel && (
                              <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                {dateInfo.timeLabel}
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="text-center whitespace-nowrap">
                          <span className="inline-flex h-6 items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-700 financial-value dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                            {totalQty} {totalQty === 1 ? "item" : "items"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap">
                          <StatusBadge
                            status={formatPaymentMethodBadgeLabel(
                              bill.paymentMethod
                            )}
                          />
                        </td>

                        <td className="whitespace-nowrap">
                          <StatusBadge status={bill.status} />
                        </td>

                        <td className="text-right font-semibold whitespace-nowrap text-slate-900 financial-value dark:text-white">
                          {formatINR(bill.total)}
                        </td>

                        <td className="text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => handleViewBill(bill)}
                                  className="table-action-btn transition-colors duration-150 hover:border-[#A11D20]/45 hover:bg-red-50/70 hover:text-[#A11D20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-1 motion-reduce:transition-none dark:hover:border-red-500/45 dark:hover:bg-red-950/35 dark:hover:text-red-400"
                                  aria-label={`View bill ${bill.billNumber}`}
                                >
                                  <Eye size={14} />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>View Bill Details</TooltipContent>
                            </Tooltip>

                            {canPrintHistory && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    onClick={() => handlePrintReceipt(bill)}
                                    className="table-action-btn transition-colors duration-150 hover:border-blue-300 hover:bg-blue-50/70 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-1 motion-reduce:transition-none dark:hover:border-blue-700 dark:hover:bg-blue-950/35 dark:hover:text-blue-400"
                                    aria-label={`Print receipt for ${bill.billNumber}`}
                                  >
                                    <Printer size={14} />
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent>Print Receipt</TooltipContent>
                              </Tooltip>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <TableEmptyState
                    colSpan={7}
                    icon={<Layers size={22} />}
                    title="No matching bills found"
                    description={
                      isFiltered
                        ? "Try adjusting or clearing your search and filter options."
                        : "No billing records have been created yet."
                    }
                    action={
                      isFiltered ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleClearFilters}
                        >
                          Reset Filters
                        </Button>
                      ) : undefined
                    }
                  />
                )}
              </tbody>
            </ErpTable>
          </TableScrollWrapper>

          {sortedBills.length > 0 && (
            <TablePagination
              currentPage={safeCurrentPage}
              totalPages={totalPages}
              totalItems={sortedBills.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setCurrentPage(1);
              }}
              itemLabel="bills"
            />
          )}
        </DataTableContainer>

        {/* Modals */}
        <BillDetailModal
          open={detailOpen}
          onOpenChange={setDetailOpen}
          bill={selectedBill}
          onPrint={canPrintHistory ? handlePrintReceipt : undefined}
        />

        {receiptBill !== null && (
          <BillReceipt
            open={receiptOpen}
            onOpenChange={setReceiptOpen}
            bill={receiptBill}
            doneLabel="Close Preview"
          />
        )}
      </div>
    </TooltipProvider>
  );
}
