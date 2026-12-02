"use client";

import { useMemo, useState } from "react";
import { Clock, CreditCard, Wallet } from "lucide-react";
import { toast } from "sonner";

import { StatCard } from "@/components/common/stat-card";
import { StatusBadge } from "@/components/common/status-badge";
import {
  DataTableContainer,
  ErpTable,
  TableEmptyState,
  TableScrollWrapper,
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
  computePaymentReportRows,
  filterBillsByDateBounds,
} from "@/features/reports/report-aggregations";
import { exportRowsToCsv } from "@/features/reports/report-export";
import {
  formatINR,
  formatPaymentMethodBadgeLabel,
} from "@/features/billing/bill-formatters";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "last30days",
  startDate: "",
  endDate: "",
};

const BAR_MAP: Record<string, string> = {
  cash: "bg-emerald-500",
  upi: "bg-blue-500",
  card: "bg-violet-500",
  split: "bg-[#A11D20] dark:bg-red-500",
};

export function PaymentReportView() {
  const { isClient, bills } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);
  const [methodFilter, setMethodFilter] = useState("ALL");

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const paymentSummary = useMemo(() => {
    if (!isClient) {
      return {
        rows: [],
        totalCollected: 0,
        totalPending: 0,
        splitCashTotal: 0,
        splitUpiTotal: 0,
      };
    }
    const scoped = filterBillsByDateBounds(bills, bounds);
    return computePaymentReportRows(scoped);
  }, [bills, bounds, isClient]);

  const visibleRows = useMemo(() => {
    if (methodFilter === "ALL") return paymentSummary.rows;
    return paymentSummary.rows.filter((r) => r.method === methodFilter);
  }, [paymentSummary.rows, methodFilter]);

  const totalTx = useMemo(
    () => visibleRows.reduce((s, r) => s + r.totalTransactions, 0),
    [visibleRows]
  );

  const handleExportCsv = () => {
    const headers = [
      "Payment Method",
      "Paid Transactions",
      "Total Collected (INR)",
      "Pending Bills",
      "Pending Amount (INR)",
      "Share (%)",
    ];
    const rows = visibleRows.map((r) => [
      r.label,
      r.collectedCount,
      r.collectedAmount.toFixed(2),
      r.pendingCount,
      r.pendingAmount.toFixed(2),
      r.sharePercent.toFixed(1),
    ]);
    if (exportRowsToCsv("payment-report", headers, rows)) {
      toast.success("Payment report CSV exported");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Payment Reports"
        description="Analyze collections, pending amounts, and transaction counts across Cash, UPI, Card, and Split settlements."
        icon={<CreditCard size={19} />}
        breadcrumbLabel="Payment Reports"
        onExportCsv={handleExportCsv}
        exportDisabled={visibleRows.length === 0}
      />

      <ReportFilterBar
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        hasActiveFilters={
          dateRange.preset !== "last30days" || methodFilter !== "ALL"
        }
        onResetFilters={() => {
          setDateRange(DEFAULT_RANGE);
          setMethodFilter("ALL");
        }}
        summaryText={`${totalTx} non-cancelled transactions · ${bounds.label || "All Time"}`}
      >
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-semibold text-slate-600 dark:text-slate-300">
            Method Filter:
          </span>
          {(
            [
              { id: "ALL", label: "All Methods" },
              { id: "cash", label: "Cash" },
              { id: "upi", label: "UPI" },
              { id: "card", label: "Card" },
              { id: "split", label: "Split Payment" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMethodFilter(opt.id)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                methodFilter === opt.id
                  ? "border-[#A11D20] bg-[#A11D20] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </ReportFilterBar>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <StatCard
          title="Total Collected"
          value={formatINR(paymentSummary.totalCollected)}
          subtitle="Settled Cash, UPI, Card & Split total"
          icon={Wallet}
          tone="success"
        />
        <StatCard
          title="Pending Amount"
          value={formatINR(paymentSummary.totalPending)}
          subtitle="Awaiting settlement confirmation"
          icon={Clock}
          tone="warning"
        />
        <StatCard
          title="Non-Cancelled Bills"
          value={totalTx}
          subtitle="Settled + pending invoices"
          icon={CreditCard}
          tone="neutral"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <ReportShareListCard
            title="Payment Distribution"
            subtitle="Percentage share of collected payments (zero double counting)"
            rows={
              paymentSummary.totalCollected > 0
                ? visibleRows.map((r) => ({
                    key: r.method,
                    label: r.label,
                    valueDisplay: formatINR(r.collectedAmount),
                    subLabel: `${r.collectedCount} paid`,
                    percent: r.sharePercent,
                    barClass: BAR_MAP[r.method] ?? "bg-[#A11D20]",
                  }))
                : []
            }
          />
        </div>

        <div className="space-y-3 xl:col-span-7">
          <DataTableContainer>
            <TableScrollWrapper>
              <ErpTable className="[&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
                <thead>
                  <tr>
                    <th>Payment Method</th>
                    <th className="text-center">Transactions</th>
                    <th className="text-right">Total Collected</th>
                    <th className="text-right">Pending Amount</th>
                    <th className="text-right">Share</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleRows.length > 0 ? (
                    visibleRows.map((row) => (
                      <tr
                        key={row.method}
                        className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                      >
                        <td>
                          <StatusBadge
                            status={formatPaymentMethodBadgeLabel(row.method)}
                          />
                        </td>
                        <td className="text-center font-semibold financial-value">
                          {row.totalTransactions}
                        </td>
                        <td className="text-right font-semibold text-emerald-700 financial-value dark:text-emerald-400">
                          {formatINR(row.collectedAmount)}
                        </td>
                        <td className="text-right font-medium text-amber-700 financial-value dark:text-amber-300">
                          {formatINR(row.pendingAmount)}
                        </td>
                        <td className="text-right font-semibold financial-value">
                          {row.sharePercent.toFixed(1)}%
                        </td>
                      </tr>
                    ))
                  ) : (
                    <TableEmptyState
                      colSpan={5}
                      title="No payment data"
                      description="No matching payment records found."
                    />
                  )}
                </tbody>
              </ErpTable>
            </TableScrollWrapper>
          </DataTableContainer>

          {(paymentSummary.splitCashTotal > 0 ||
            paymentSummary.splitUpiTotal > 0) && (
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/75 px-4 py-3 text-xs text-slate-600 dark:border-[#343A40] dark:bg-[#141619] dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">
                Split Payment Composition:
              </strong>{" "}
              Split bills above combine{" "}
              <span className="font-semibold financial-value">
                {formatINR(paymentSummary.splitCashTotal)}
              </span>{" "}
              in Cash +{" "}
              <span className="font-semibold financial-value">
                {formatINR(paymentSummary.splitUpiTotal)}
              </span>{" "}
              in UPI (tracked under the Split row to avoid double-counting revenue).
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
