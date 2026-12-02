"use client";

import { useMemo, useState } from "react";
import { Eye, IndianRupee, Search, X, XCircle } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import {
  DataTableContainer,
  ErpTable,
  TableEmptyState,
  TablePagination,
  TableScrollWrapper,
} from "@/components/common/data-table";
import { BillDetailModal } from "@/components/billing/bill-detail-modal";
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
} from "@/features/billing/bill-formatters";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "all",
  startDate: "",
  endDate: "",
};

export function CancelledBillsReportView() {
  const { isClient, bills } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBill, setSelectedBill] =
    useState<CompletedBillRecord | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const cancelledList = useMemo(() => {
    if (!isClient) return [];
    const scoped = filterBillsByDateBounds(bills, bounds).filter(
      (b) => b.status === "Cancelled"
    );
    const q = searchTerm.trim().toLowerCase();
    return scoped
      .filter((b) =>
        q
          ? b.billNumber.toLowerCase().includes(q) ||
            (b.notes || "").toLowerCase().includes(q)
          : true
      )
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [bills, bounds, searchTerm, isClient]);

  const cancelledValue = useMemo(
    () => cancelledList.reduce((s, b) => s + (Number(b.total) || 0), 0),
    [cancelledList]
  );

  const totalPages = Math.max(1, Math.ceil(cancelledList.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = cancelledList.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleExportCsv = () => {
    const headers = [
      "Bill Number",
      "Date & Time",
      "Bill Amount (INR)",
      "Reason / Notes",
      "Status",
    ];
    const rows = cancelledList.map((b) => [
      b.billNumber,
      b.date,
      (Number(b.total) || 0).toFixed(2),
      b.notes?.trim() || "Not specified",
      b.status,
    ]);
    if (exportRowsToCsv("cancelled-voided-bills-report", headers, rows)) {
      toast.success("Cancelled bills CSV exported");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Cancelled & Voided Bills"
        description="Audit voided invoices separately from paid sales revenue."
        icon={<XCircle size={19} />}
        breadcrumbLabel="Cancelled & Voided Bills"
        onExportCsv={handleExportCsv}
        exportDisabled={cancelledList.length === 0}
      />

      <ReportFilterBar
        dateRange={dateRange}
        onDateRangeChange={(next) => {
          setDateRange(next);
          setPage(1);
        }}
        hasActiveFilters={dateRange.preset !== "all" || searchTerm !== ""}
        onResetFilters={() => {
          setDateRange(DEFAULT_RANGE);
          setSearchTerm("");
          setPage(1);
        }}
        summaryText={`${cancelledList.length} voided bills excluded from paid revenue (${bounds.label || "All Time"})`}
      >
        <div className="group relative max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />
          <Input
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search cancelled bill number or note..."
            aria-label="Search cancelled bills"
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
      </ReportFilterBar>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <StatCard
          title="Cancelled / Voided Bills"
          value={cancelledList.length}
          subtitle="Excluded from settled sales metrics"
          icon={XCircle}
          tone="danger"
        />
        <StatCard
          title="Voided Bill Value"
          value={formatINR(cancelledValue)}
          subtitle="Total cancelled invoice face value"
          icon={IndianRupee}
          tone="neutral"
        />
      </div>

      <DataTableContainer>
        <TableScrollWrapper>
          <ErpTable className="min-w-[720px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
            <thead>
              <tr>
                <th>Bill Number</th>
                <th>Recorded / Cancellation Date</th>
                <th>Stored Reason / Notes</th>
                <th>Status</th>
                <th className="text-right">Bill Amount</th>
                <th className="report-no-print text-center">Details</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length > 0 ? (
                paginated.map((bill) => {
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
                      <td className="max-w-[240px] truncate text-xs text-slate-500 dark:text-slate-400">
                        {bill.notes?.trim() || "Not specified"}
                      </td>
                      <td>
                        <StatusBadge status={bill.status} />
                      </td>
                      <td className="text-right font-semibold text-red-600 financial-value dark:text-red-400">
                        {formatINR(bill.total)}
                      </td>
                      <td className="report-no-print text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBill(bill);
                            setDetailOpen(true);
                          }}
                          title="Inspect Voided Bill"
                          aria-label={`View ${bill.billNumber}`}
                          className="table-action-btn hover:border-[#A11D20]/45 hover:text-[#A11D20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20]"
                        >
                          <Eye size={14} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <TableEmptyState
                  colSpan={6}
                  title="No cancelled or voided bills found"
                  description="All invoices in the selected window are Paid or Pending."
                />
              )}
            </tbody>
          </ErpTable>
        </TableScrollWrapper>

        {cancelledList.length > 0 && (
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={cancelledList.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemLabel="voided bills"
          />
        )}
      </DataTableContainer>

      <BillDetailModal
        open={detailOpen}
        onOpenChange={setDetailOpen}
        bill={selectedBill}
      />
    </div>
  );
}
