"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CreditCard,
  IndianRupee,
  ReceiptText,
  TrendingUp,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { StatCard } from "@/components/common/stat-card";
import {
  ReportFilterBar,
  ReportPageHeader,
  useReportDataSources,
} from "@/components/reports/report-shell";
import {
  ReportShareListCard,
  ReportTrendChart,
  type HorizontalShareRow,
} from "@/components/reports/report-charts";
import {
  resolveDateRangeBounds,
  type ReportDateRangeFilter,
} from "@/features/reports/report-filters";
import { computeDashboardReport } from "@/features/reports/report-aggregations";
import { REPORT_NAV_ITEMS } from "@/features/reports/report-nav";
import { exportRowsToCsv } from "@/features/reports/report-export";
import { formatINR } from "@/features/billing/bill-formatters";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "last30days",
  startDate: "",
  endDate: "",
};

const PAYMENT_BAR_CLASSES: Record<string, string> = {
  cash: "bg-emerald-500",
  upi: "bg-blue-500",
  card: "bg-violet-500",
  split: "bg-[#A11D20] dark:bg-red-500",
};

const QUICK_NAV_ICONS: Record<
  string,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  sales: TrendingUp,
  items: UtensilsCrossed,
  payments: CreditCard,
};

export function ReportsDashboardView() {
  const { isClient, bills, menuItems } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const dashboard = useMemo(() => {
    if (!isClient) return null;
    return computeDashboardReport(bills, menuItems, bounds);
  }, [bills, menuItems, bounds, isClient]);

  const handleExportCsv = () => {
    if (!dashboard) return;
    const headers = [
      "Date",
      "Paid Bills",
      "Pending Bills",
      "Cancelled Bills",
      "Total Bills",
      "Paid Sales (INR)",
      "Avg Bill Value (INR)",
    ];
    const rows = dashboard.dailyTrend.map((day) => [
      day.dateLabel,
      day.paidBills,
      day.pendingBills,
      day.cancelledBills,
      day.totalBills,
      day.sales.toFixed(2),
      day.avgBillValue.toFixed(2),
    ]);
    if (exportRowsToCsv("everykadai-reports-dashboard", headers, rows)) {
      toast.success("Reports overview CSV exported");
    }
  };

  const paymentShareRows: HorizontalShareRow[] = useMemo(() => {
    if (!dashboard || dashboard.totalPaymentsReceived <= 0) return [];
    return dashboard.paymentDistribution.map((row) => ({
      key: row.method,
      label: row.label,
      valueDisplay: formatINR(row.collectedAmount),
      subLabel: `${row.collectedCount} paid ${row.collectedCount === 1 ? "bill" : "bills"}`,
      percent: row.sharePercent,
      barClass: PAYMENT_BAR_CLASSES[row.method] ?? "bg-[#A11D20]",
    }));
  }, [dashboard]);

  const reportLinks = REPORT_NAV_ITEMS.filter(
    (item) => item.id !== "dashboard"
  );

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Reports & Analytics"
        description="Overview of restaurant sales, bill counts, average order value, and payment collections."
        icon={<BarChart3 size={19} />}
        showBackToDashboard={false}
        onExportCsv={handleExportCsv}
        exportDisabled={!dashboard || dashboard.dailyTrend.length === 0}
      />

      <ReportFilterBar
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        hasActiveFilters={dateRange.preset !== "last30days"}
        onResetFilters={() => setDateRange(DEFAULT_RANGE)}
        summaryText={`Reporting Period: ${bounds.label || "Loading..."} · ${dashboard?.totalBills ?? 0} total bills`}
      />

      {/* Simple 4-KPI Overview */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Sales"
          value={formatINR(dashboard?.totalSales ?? 0)}
          subtitle={`From ${dashboard?.paidBillsCount ?? 0} paid bills`}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          title="Number of Bills"
          value={dashboard?.totalBills ?? 0}
          subtitle={`${dashboard?.paidBillsCount ?? 0} paid · ${dashboard?.pendingBillsCount ?? 0} pending · ${dashboard?.cancelledBillsCount ?? 0} cancelled`}
          icon={ReceiptText}
          tone="neutral"
        />
        <StatCard
          title="Average Bill Value"
          value={formatINR(dashboard?.averageBillValue ?? 0)}
          subtitle="Mean value per settled invoice"
          icon={TrendingUp}
          tone="brand"
        />
        <StatCard
          title="Payment Summary"
          value={formatINR(dashboard?.totalPaymentsReceived ?? 0)}
          subtitle={
            (dashboard?.pendingAmount ?? 0) > 0
              ? `Pending: ${formatINR(dashboard?.pendingAmount ?? 0)}`
              : "All active bills settled"
          }
          icon={Wallet}
          tone={(dashboard?.pendingAmount ?? 0) > 0 ? "warning" : "success"}
        />
      </div>

      {/* Focused Sales Trend + Payment Summary */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ReportTrendChart
            title="Sales Trend"
            subtitle="Daily settled sales for the selected period"
            bars={(dashboard?.dailyTrend ?? []).map((d) => ({
              key: d.dateKey,
              shortLabel: d.shortLabel,
              fullLabel: d.dateLabel,
              value: d.sales,
              count: d.paidBills,
            }))}
          />
        </div>

        <div className="xl:col-span-5">
          <ReportShareListCard
            title="Payment Summary"
            subtitle="Settled collections across Cash, UPI, Card & Split"
            rows={paymentShareRows}
            viewAllHref="/reports/payments"
            emptyTitle="No settled payments"
            emptyDescription="Complete a counter bill to view payment shares."
          />
        </div>
      </div>

      {/* Quick Navigation to the 3 Essential Report Pages */}
      <section className="stat-card-erp report-no-print p-4 sm:p-5">
        <div className="mb-3">
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Detailed Reports
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Open a focused report view for daily figures, dish breakdown, or settlement channels.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {reportLinks.map((item) => {
            const Icon = QUICK_NAV_ICONS[item.id] ?? TrendingUp;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 transition-colors duration-150 hover:border-[#A11D20]/45 hover:bg-red-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:border-[#343A40] dark:bg-[#141619] dark:hover:border-red-500/45 dark:hover:bg-red-950/20"
              >
                <div className="flex min-w-0 items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                    <Icon size={17} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 group-hover:text-[#A11D20] dark:text-white dark:group-hover:text-red-400">
                      {item.label}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.description}
                    </p>
                  </div>
                </div>
                <ArrowRight
                  size={15}
                  className="mt-1 shrink-0 text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#A11D20] motion-reduce:transition-none dark:group-hover:text-red-400"
                />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
