"use client";

import { useMemo, useState } from "react";
import { Eye, FileSpreadsheet, Printer, Search, X } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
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
import {
  ReportFilterBar,
  ReportPageHeader,
  useReportDataSources,
} from "@/components/reports/report-shell";
import {
  resolveDateRangeBounds,
  type ReportDateRangeFilter,
} from "@/features/reports/report-filters";
import { filterBillsByDateBounds } from "@/features/reports/report-aggregations";
import { exportRowsToCsv } from "@/features/reports/report-export";
import type { CompletedBillRecord } from "@/features/billing/bill.types";
import {
  formatBillDateTime,
  formatINR,
  formatPaymentMethodBadgeLabel,
} from "@/features/billing/bill-formatters";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "last30days",
  startDate: "",
  endDate: "",
};

type BillSortField = "billNumber" | "createdAt" | "items" | "status" | "total";

export function BillsReportView() {
  const { isClient, bills } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [paymentFilter, setPaymentFilter] = useState("ALL");
  const [sortField, setSortField] = useState<BillSortField>("createdAt");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [selectedBill, setSelectedBill] =
    useState<CompletedBillRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [receiptBill, setReceiptBill] = useState<CompletedBill | null>(null);

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const filteredBills = useMemo(() => {
    if (!isClient) return [];
    const scoped = filterBillsByDateBounds(bills, bounds);
    const q = searchTerm.trim().toLowerCase();
    return scoped.filter((bill) => {
      if (q && !bill.billNumber.toLowerCase().includes(q)) return false;
      if (
        statusFilter !== "ALL" &&
        bill.status.toLowerCase() !== statusFilter.toLowerCase()
      ) {
        return false;
      }
      if (
        paymentFilter !== "ALL" &&
        bill.paymentMethod.toLowerCase() !== paymentFilter.toLowerCase()
      ) {
        return false;
      }
      return true;
    });
  }, [bills, bounds, searchTerm, statusFilter, paymentFilter, isClient]);

  const sortedBills = useMemo(() => {
    return [...filteredBills].sort((a, b) => {
      let cmp = 0;
      if (sortField === "billNumber") {
        cmp = a.billNumber.localeCompare(b.billNumber, undefined, {
          numeric: true,
        });
      } else if (sortField === "createdAt") {
        cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      } else if (sortField === "items") {
        const qa = a.items.reduce((s, i) => s + i.quantity, 0);
        const qb = b.items.reduce((s, i) => s + i.quantity, 0);
        cmp = qa - qb;
      } else if (sortField === "status") {
        cmp = a.status.localeCompare(b.status);
      } else {
        cmp = a.total - b.total;
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [filteredBills, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedBills.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = sortedBills.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSort = (field: BillSortField) => {
    setPage(1);
    if (sortField === field) setSortAsc((p) => !p);
    else {
      setSortField(field);
      setSortAsc(field === "billNumber" || field === "status");
    }
  };

  const handleReset = () => {
    setDateRange(DEFAULT_RANGE);
    setSearchTerm("");
    setStatusFilter("ALL");
    setPaymentFilter("ALL");
    setPage(1);
  };

  const handlePrintReceipt = (record: CompletedBillRecord) => {
    setDetailOpen(false);
    setReceiptBill({
      billNumber: record.billNumber,
      date: record.date,
      items: record.items.map((i) => ({
        id: i.id,
        name: i.name,
        price: i.price,
        quantity: i.quantity,
      })),
      subtotal: record.subtotal,
      tax: record.tax,
      taxRate: record.taxRate,
      total: record.total,
      paymentMethod: record.paymentDetails || record.paymentMethod,
    });
    setReceiptOpen(true);
  };

  const handleExportCsv = () => {
    const headers = [
      "Bill Number",
      "Date & Time",
      "Items Count",
      "Payment Method",
      "Status",
      "Total Amount (INR)",
    ];
    const rows = sortedBills.map((b) => [
      b.billNumber,
      b.date,
      b.items.reduce((s, i) => s + i.quantity, 0),
      formatPaymentMethodBadgeLabel(b.paymentMethod),
      b.status,
      (Number(b.total) || 0).toFixed(2),
    ]);
    if (exportRowsToCsv("bill-invoice-report", headers, rows)) {
      toast.success("Bill / Invoice report CSV exported");
    }
  };

  const isFiltered =
    dateRange.preset !== "last30days" ||
    searchTerm !== "" ||
    statusFilter !== "ALL" ||
    paymentFilter !== "ALL";

  return (
    <TooltipProvider>
      <div className="space-y-4 sm:space-y-5">
        <ReportPageHeader
          title="Bill / Invoice Reports"
          description="Filter and export all restaurant bills with status, settlement channel, items count, and totals."
          icon={<FileSpreadsheet size={19} />}
          breadcrumbLabel="Bill / Invoice Reports"
          onExportCsv={handleExportCsv}
          exportDisabled={sortedBills.length === 0}
        />

        <ReportFilterBar
          dateRange={dateRange}
          onDateRangeChange={(next) => {
            setDateRange(next);
            setPage(1);
          }}
          hasActiveFilters={isFiltered}
          onResetFilters={handleReset}
          summaryText={`${sortedBills.length} matching invoices (${bounds.label || "All Time"})`}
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
                placeholder="Search bill number..."
                aria-label="Search bill number"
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
              value={paymentFilter}
              onValueChange={(val) => {
                setPaymentFilter(val);
                setPage(1);
              }}
            >
              <SelectTrigger
                aria-label="Filter by payment method"
                className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              >
                <SelectValue placeholder="All Payment Methods" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Payment Methods</SelectItem>
                <SelectItem value="cash">Cash</SelectItem>
                <SelectItem value="upi">UPI</SelectItem>
                <SelectItem value="card">Card</SelectItem>
                <SelectItem value="split">Split</SelectItem>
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
                aria-label="Filter by bill status"
                className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              >
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Statuses</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </ReportFilterBar>

        <DataTableContainer>
          <TableScrollWrapper>
            <ErpTable className="min-w-[860px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
              <thead>
                <tr>
                  <th>
                    <TableSortHeader
                      label="Bill Number"
                      active={sortField === "billNumber"}
                      direction={sortAsc ? "asc" : "desc"}
                      onClick={() => handleSort("billNumber")}
                    />
                  </th>
                  <th>
                    <TableSortHeader
                      label="Date & Time"
                      active={sortField === "createdAt"}
                      direction={sortAsc ? "asc" : "desc"}
                      onClick={() => handleSort("createdAt")}
                    />
                  </th>
                  <th className="text-center">
                    <TableSortHeader
                      label="Items Count"
                      align="center"
                      active={sortField === "items"}
                      direction={sortAsc ? "asc" : "desc"}
                      onClick={() => handleSort("items")}
                    />
                  </th>
                  <th>Payment Method</th>
                  <th>
                    <TableSortHeader
                      label="Bill Status"
                      active={sortField === "status"}
                      direction={sortAsc ? "asc" : "desc"}
                      onClick={() => handleSort("status")}
                    />
                  </th>
                  <th className="text-right">
                    <TableSortHeader
                      label="Total Amount"
                      align="right"
                      active={sortField === "total"}
                      direction={sortAsc ? "asc" : "desc"}
                      onClick={() => handleSort("total")}
                    />
                  </th>
                  <th className="report-no-print text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginated.length > 0 ? (
                  paginated.map((bill) => {
                    const totalQty = bill.items.reduce(
                      (s, i) => s + i.quantity,
                      0
                    );
                    const dateInfo = formatBillDateTime(
                      bill.createdAt,
                      bill.date
                    );
                    return (
                      <tr
                        key={bill.billNumber}
                        className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                      >
                        <td className="font-semibold text-slate-900 financial-value dark:text-white">
                          {bill.billNumber}
                        </td>
                        <td className="text-xs text-slate-600 financial-value dark:text-slate-300">
                          {dateInfo.dateLabel}
                          {dateInfo.timeLabel ? ` · ${dateInfo.timeLabel}` : ""}
                        </td>
                        <td className="text-center">
                          <span className="inline-flex h-6 items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-700 financial-value dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                            {totalQty} {totalQty === 1 ? "item" : "items"}
                          </span>
                        </td>
                        <td>
                          <StatusBadge
                            status={formatPaymentMethodBadgeLabel(
                              bill.paymentMethod
                            )}
                          />
                        </td>
                        <td>
                          <StatusBadge status={bill.status} />
                        </td>
                        <td className="text-right font-semibold text-slate-900 financial-value dark:text-white">
                          {formatINR(bill.total)}
                        </td>
                        <td className="report-no-print text-center whitespace-nowrap">
                          <div className="inline-flex items-center justify-center gap-1.5">
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedBill(bill);
                                    setDetailOpen(true);
                                  }}
                                  aria-label={`View ${bill.billNumber}`}
                                  className="table-action-btn hover:border-[#A11D20]/45 hover:text-[#A11D20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20]"
                                >
                                  <Eye size={14} />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>View Invoice</TooltipContent>
                            </Tooltip>

                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  onClick={() => handlePrintReceipt(bill)}
                                  aria-label={`Print ${bill.billNumber}`}
                                  className="table-action-btn hover:border-blue-300 hover:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20]"
                                >
                                  <Printer size={14} />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent>Reprint Receipt</TooltipContent>
                            </Tooltip>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <TableEmptyState
                    colSpan={7}
                    title="No bills match these criteria"
                    description="Try resetting filters or broadening the selected date period."
                  />
                )}
              </tbody>
            </ErpTable>
          </TableScrollWrapper>

          {sortedBills.length > 0 && (
            <TablePagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={sortedBills.length}
              pageSize={pageSize}
              onPageChange={setPage}
              onPageSizeChange={(size) => {
                setPageSize(size);
                setPage(1);
              }}
              itemLabel="bills"
            />
          )}
        </DataTableContainer>

        <BillDetailModal
          open={detailOpen}
          onOpenChange={setDetailOpen}
          bill={selectedBill}
          onPrint={handlePrintReceipt}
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
