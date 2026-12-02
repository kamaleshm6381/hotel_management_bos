"use client";

import { useMemo, useState } from "react";
import { FileText, Info, Percent, ReceiptText } from "lucide-react";
import { toast } from "sonner";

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
import {
  resolveDateRangeBounds,
  type ReportDateRangeFilter,
} from "@/features/reports/report-filters";
import {
  computeTaxGstReport,
  filterBillsByDateBounds,
} from "@/features/reports/report-aggregations";
import { exportRowsToCsv } from "@/features/reports/report-export";
import {
  formatBillDateTime,
  formatINR,
} from "@/features/billing/bill-formatters";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "last30days",
  startDate: "",
  endDate: "",
};

export function TaxGstReportView() {
  const { isClient, bills } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);
  const [typeFilter, setTypeFilter] = useState<"ALL" | "GST" | "NON_GST">("ALL");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const taxSummary = useMemo(() => {
    if (!isClient) {
      return {
        totalActiveBills: 0,
        gstBillsCount: 0,
        nonGstBillsCount: 0,
        gstTaxableSales: 0,
        totalGstCollected: 0,
        nonGstSales: 0,
        rows: [],
      };
    }
    const scoped = filterBillsByDateBounds(bills, bounds);
    return computeTaxGstReport(scoped);
  }, [bills, bounds, isClient]);

  const filteredRows = useMemo(() => {
    const base = [...taxSummary.rows].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (typeFilter === "GST") {
      return base.filter(
        (b) => (Number(b.tax) || 0) > 0 || (Number(b.taxRate) || 0) > 0
      );
    }
    if (typeFilter === "NON_GST") {
      return base.filter(
        (b) => (Number(b.tax) || 0) === 0 && (Number(b.taxRate) || 0) === 0
      );
    }
    return base;
  }, [taxSummary.rows, typeFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredRows.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleExportCsv = () => {
    const headers = [
      "Bill Number",
      "Date",
      "Status",
      "Billing Type",
      "Taxable Subtotal (INR)",
      "Stored Tax Rate (%)",
      "Stored GST Amount (INR)",
      "Total Amount (INR)",
    ];
    const rows = filteredRows.map((b) => {
      const hasTax = (Number(b.tax) || 0) > 0 || (Number(b.taxRate) || 0) > 0;
      return [
        b.billNumber,
        b.date,
        b.status,
        hasTax ? "GST" : "Non-GST",
        (Number(b.subtotal) || 0).toFixed(2),
        Number(b.taxRate) || 0,
        (Number(b.tax) || 0).toFixed(2),
        (Number(b.total) || 0).toFixed(2),
      ];
    });
    if (exportRowsToCsv("tax-gst-report", headers, rows)) {
      toast.success("Tax & GST report CSV exported");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Tax & GST Reports"
        description="Inspect actual stored invoice tax, taxable subtotal, and GST vs Non-GST bill breakdown."
        icon={<Percent size={19} />}
        breadcrumbLabel="Tax & GST Reports"
        onExportCsv={handleExportCsv}
        exportDisabled={filteredRows.length === 0}
      />

      <ReportFilterBar
        dateRange={dateRange}
        onDateRangeChange={(next) => {
          setDateRange(next);
          setPage(1);
        }}
        hasActiveFilters={
          dateRange.preset !== "last30days" || typeFilter !== "ALL"
        }
        onResetFilters={() => {
          setDateRange(DEFAULT_RANGE);
          setTypeFilter("ALL");
          setPage(1);
        }}
        summaryText={`${filteredRows.length} non-cancelled invoices (${bounds.label || "All Time"})`}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-600 dark:text-slate-300">
            Tax Category:
          </span>
          {(
            [
              { id: "ALL", label: "All Bills" },
              { id: "GST", label: `GST Billed (${taxSummary.gstBillsCount})` },
              {
                id: "NON_GST",
                label: `Non-GST (${taxSummary.nonGstBillsCount})`,
              },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setTypeFilter(opt.id);
                setPage(1);
              }}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                typeFilter === opt.id
                  ? "border-[#A11D20] bg-[#A11D20] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </ReportFilterBar>

      <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
        <Info size={15} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
        <p className="leading-relaxed">
          Values reflect <strong>exact stored invoice tax &amp; taxRate fields</strong> without recalculation. Separate CGST/SGST/IGST columns are omitted because stored invoice records hold an aggregate tax total only.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="GST Taxable Sales"
          value={formatINR(taxSummary.gstTaxableSales)}
          subtitle={`${taxSummary.gstBillsCount} GST-billed invoices`}
          icon={ReceiptText}
          tone="neutral"
        />
        <StatCard
          title="Stored GST Collected"
          value={formatINR(taxSummary.totalGstCollected)}
          subtitle="Sum of stored invoice tax fields"
          icon={Percent}
          tone="brand"
        />
        <StatCard
          title="Non-GST Sales"
          value={formatINR(taxSummary.nonGstSales)}
          subtitle={`${taxSummary.nonGstBillsCount} zero-tax bills`}
          icon={FileText}
          tone="success"
        />
        <StatCard
          title="Active Invoices"
          value={taxSummary.totalActiveBills}
          subtitle="Cancelled bills excluded"
          icon={ReceiptText}
          tone="neutral"
        />
      </div>

      <DataTableContainer>
        <TableScrollWrapper>
          <ErpTable className="min-w-[820px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
            <thead>
              <tr>
                <th>Bill Number</th>
                <th>Date &amp; Time</th>
                <th>Tax Mode</th>
                <th>Status</th>
                <th className="text-right">Taxable Subtotal</th>
                <th className="text-center">Rate</th>
                <th className="text-right">GST Amount</th>
                <th className="text-right">Invoice Total</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length > 0 ? (
                paginated.map((bill) => {
                  const dateInfo = formatBillDateTime(
                    bill.createdAt,
                    bill.date
                  );
                  const isGst =
                    (Number(bill.tax) || 0) > 0 ||
                    (Number(bill.taxRate) || 0) > 0;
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
                      <td>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                            isGst
                              ? "border-red-200 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
                              : "border-slate-200 bg-slate-100 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300"
                          }`}
                        >
                          {isGst ? "GST" : "Non-GST"}
                        </span>
                      </td>
                      <td>
                        <StatusBadge status={bill.status} />
                      </td>
                      <td className="text-right financial-value">
                        {formatINR(bill.subtotal)}
                      </td>
                      <td className="text-center financial-value">
                        {Number(bill.taxRate) || 0}%
                      </td>
                      <td className="text-right font-semibold financial-value">
                        {formatINR(bill.tax)}
                      </td>
                      <td className="text-right font-semibold text-slate-900 financial-value dark:text-white">
                        {formatINR(bill.total)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <TableEmptyState
                  colSpan={8}
                  title="No matching invoices found"
                  description="Adjust your date range or tax filter."
                />
              )}
            </tbody>
          </ErpTable>
        </TableScrollWrapper>

        {filteredRows.length > 0 && (
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredRows.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemLabel="invoices"
          />
        )}
      </DataTableContainer>
    </div>
  );
}
