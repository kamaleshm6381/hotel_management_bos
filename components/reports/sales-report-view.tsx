"use client";

import { useMemo, useState } from "react";
import { IndianRupee, ReceiptText, TrendingUp } from "lucide-react";
import { toast } from "sonner";

import { StatCard } from "@/components/common/stat-card";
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
import { ReportTrendChart } from "@/components/reports/report-charts";
import {
  getLocalDateKey,
  getLocalMonthKey,
  resolveDateRangeBounds,
  type ReportDateRangeFilter,
} from "@/features/reports/report-filters";
import {
  computeDailySalesSeries,
  computeMonthlySalesSeries,
  filterBillsByDateBounds,
} from "@/features/reports/report-aggregations";
import { exportRowsToCsv } from "@/features/reports/report-export";
import { formatINR } from "@/features/billing/bill-formatters";

const DEFAULT_RANGE: ReportDateRangeFilter = {
  preset: "last30days",
  startDate: "",
  endDate: "",
};

type SalesSortKey = "dateKey" | "paidBills" | "sales" | "avgBillValue";

export function SalesReportView() {
  const { isClient, bills } = useReportDataSources();
  const [dateRange, setDateRange] =
    useState<ReportDateRangeFilter>(DEFAULT_RANGE);
  const [sortField, setSortField] = useState<SalesSortKey>("dateKey");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const bounds = useMemo(
    () =>
      isClient
        ? resolveDateRangeBounds(dateRange)
        : { startMs: null, endMs: null, label: "" },
    [dateRange, isClient]
  );

  const scopedBills = useMemo(
    () => (isClient ? filterBillsByDateBounds(bills, bounds) : []),
    [bills, bounds, isClient]
  );

  const dailyRows = useMemo(
    () => computeDailySalesSeries(scopedBills),
    [scopedBills]
  );

  const monthlyRows = useMemo(
    () => computeMonthlySalesSeries(scopedBills),
    [scopedBills]
  );

  const metrics = useMemo(() => {
    if (!isClient) {
      return {
        totalSales: 0,
        billCount: 0,
        paidCount: 0,
        avgBill: 0,
        dailyLatest: 0,
        monthlyLatest: 0,
      };
    }

    const paidBills = scopedBills.filter((b) => b.status === "Paid");
    const totalSales = paidBills.reduce((s, b) => s + (Number(b.total) || 0), 0);
    const paidCount = paidBills.length;
    const avgBill = paidCount > 0 ? totalSales / paidCount : 0;
    const now = new Date();
    const todayStr = getLocalDateKey(now);
    const currentMonthStr = getLocalMonthKey(now);
    const dailyLatest = dailyRows.find((d) => d.dateKey === todayStr)?.sales ?? 0;
    const monthlyLatest =
      monthlyRows.find((m) => m.monthKey === currentMonthStr)?.sales ?? totalSales;

    return {
      totalSales,
      billCount: scopedBills.length,
      paidCount,
      avgBill,
      dailyLatest,
      monthlyLatest,
    };
  }, [isClient, scopedBills, dailyRows, monthlyRows]);

  const sortedDaily = useMemo(() => {
    return [...dailyRows].sort((a, b) => {
      let cmp = 0;
      if (sortField === "dateKey") cmp = a.dateKey.localeCompare(b.dateKey);
      else if (sortField === "paidBills") cmp = a.paidBills - b.paidBills;
      else if (sortField === "sales") cmp = a.sales - b.sales;
      else if (sortField === "avgBillValue")
        cmp = a.avgBillValue - b.avgBillValue;
      return sortAsc ? cmp : -cmp;
    });
  }, [dailyRows, sortField, sortAsc]);

  const totalPages = Math.max(1, Math.ceil(sortedDaily.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paginatedDaily = sortedDaily.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSort = (field: SalesSortKey) => {
    setPage(1);
    if (sortField === field) setSortAsc((prev) => !prev);
    else {
      setSortField(field);
      setSortAsc(field === "dateKey" ? false : false);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      "Date",
      "Paid Bills",
      "Pending Bills",
      "Cancelled Bills",
      "Total Bills",
      "Total Sales (INR)",
      "Average Bill Value (INR)",
    ];
    const rows = sortedDaily.map((row) => [
      row.dateLabel,
      row.paidBills,
      row.pendingBills,
      row.cancelledBills,
      row.totalBills,
      row.sales.toFixed(2),
      row.avgBillValue.toFixed(2),
    ]);
    if (exportRowsToCsv("sales-report", headers, rows)) {
      toast.success("Sales report CSV exported");
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      <ReportPageHeader
        title="Sales Reports"
        description="Analyze settled sales revenue, daily and monthly totals, bill counts, and date-wise revenue trends."
        icon={<TrendingUp size={19} />}
        breadcrumbLabel="Sales Reports"
        onExportCsv={handleExportCsv}
        exportDisabled={sortedDaily.length === 0}
      />

      <ReportFilterBar
        dateRange={dateRange}
        onDateRangeChange={(next) => {
          setDateRange(next);
          setPage(1);
        }}
        hasActiveFilters={dateRange.preset !== "last30days"}
        onResetFilters={() => {
          setDateRange(DEFAULT_RANGE);
          setPage(1);
        }}
        summaryText={`${bounds.label || "All Time"} · ${sortedDaily.length} active ${sortedDaily.length === 1 ? "day" : "days"}`}
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Sales"
          value={formatINR(metrics.totalSales)}
          subtitle={`${metrics.paidCount} settled bills in period`}
          icon={IndianRupee}
          tone="success"
        />
        <StatCard
          title="Bill Count"
          value={metrics.billCount}
          subtitle={`${metrics.paidCount} paid · ${metrics.billCount - metrics.paidCount} non-paid`}
          icon={ReceiptText}
          tone="neutral"
        />
        <StatCard
          title="Average Bill Value"
          value={formatINR(metrics.avgBill)}
          subtitle="Mean amount per settled bill"
          icon={TrendingUp}
          tone="brand"
        />
        <StatCard
          title="Monthly Sales (Active)"
          value={formatINR(metrics.monthlyLatest)}
          subtitle={`Daily today: ${formatINR(metrics.dailyLatest)}`}
          icon={IndianRupee}
          tone="info"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ReportTrendChart
            title="Daily Sales Trend"
            subtitle="Settled revenue by calendar day"
            bars={dailyRows.map((d) => ({
              key: d.dateKey,
              shortLabel: d.shortLabel,
              fullLabel: d.dateLabel,
              value: d.sales,
              count: d.paidBills,
            }))}
          />
        </div>

        <div className="stat-card-erp overflow-hidden xl:col-span-5">
          <div className="border-b border-slate-200/80 px-5 py-3.5 dark:border-[#343A40]">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Monthly Sales Breakdown
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Aggregated settled revenue by month
            </p>
          </div>
          <div className="p-4">
            <DataTableContainer>
              <TableScrollWrapper>
                <ErpTable className="[&_th]:px-3.5 [&_th]:py-2.5 [&_td]:px-3.5 [&_td]:py-2.5">
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th className="text-center">Paid Bills</th>
                      <th className="text-right">Avg Bill</th>
                      <th className="text-right">Monthly Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {monthlyRows.length > 0 ? (
                      monthlyRows.map((m) => (
                        <tr
                          key={m.monthKey}
                          className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                        >
                          <td className="font-semibold text-slate-900 dark:text-white">
                            {m.monthLabel}
                          </td>
                          <td className="text-center financial-value">
                            {m.paidBills}
                          </td>
                          <td className="text-right text-slate-600 financial-value dark:text-slate-300">
                            {formatINR(m.avgBillValue)}
                          </td>
                          <td className="text-right font-semibold text-slate-900 financial-value dark:text-white">
                            {formatINR(m.sales)}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <TableEmptyState
                        colSpan={4}
                        title="No monthly sales data"
                        description="No paid bills found in the selected period."
                      />
                    )}
                  </tbody>
                </ErpTable>
              </TableScrollWrapper>
            </DataTableContainer>
          </div>
        </div>
      </div>

      {/* Date-wise Sales Table */}
      <DataTableContainer>
        <TableScrollWrapper>
          <ErpTable className="min-w-[780px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-2.5">
            <thead>
              <tr>
                <th>
                  <TableSortHeader
                    label="Date"
                    active={sortField === "dateKey"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("dateKey")}
                  />
                </th>
                <th className="text-center">
                  <TableSortHeader
                    label="Paid Bills"
                    align="center"
                    active={sortField === "paidBills"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("paidBills")}
                  />
                </th>
                <th className="text-center">Pending</th>
                <th className="text-center">Cancelled</th>
                <th className="text-right">
                  <TableSortHeader
                    label="Avg Bill Value"
                    align="right"
                    active={sortField === "avgBillValue"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("avgBillValue")}
                  />
                </th>
                <th className="text-right">
                  <TableSortHeader
                    label="Daily Sales"
                    align="right"
                    active={sortField === "sales"}
                    direction={sortAsc ? "asc" : "desc"}
                    onClick={() => handleSort("sales")}
                  />
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedDaily.length > 0 ? (
                paginatedDaily.map((row) => (
                  <tr
                    key={row.dateKey}
                    className="even:bg-slate-50/55 dark:even:bg-white/[0.02]"
                  >
                    <td className="font-semibold text-slate-900 financial-value dark:text-white">
                      {row.dateLabel}
                    </td>
                    <td className="text-center font-medium financial-value">
                      {row.paidBills}
                    </td>
                    <td className="text-center text-amber-700 financial-value dark:text-amber-300">
                      {row.pendingBills}
                    </td>
                    <td className="text-center text-red-600 financial-value dark:text-red-400">
                      {row.cancelledBills}
                    </td>
                    <td className="text-right text-slate-600 financial-value dark:text-slate-300">
                      {formatINR(row.avgBillValue)}
                    </td>
                    <td className="text-right font-semibold text-slate-900 financial-value dark:text-white">
                      {formatINR(row.sales)}
                    </td>
                  </tr>
                ))
              ) : (
                <TableEmptyState
                  colSpan={6}
                  title="No date-wise sales records found"
                  description="Adjust your date filter or create bills at the counter."
                />
              )}
            </tbody>
          </ErpTable>
        </TableScrollWrapper>

        {sortedDaily.length > 0 && (
          <TablePagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={sortedDaily.length}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
            itemLabel="days"
          />
        )}
      </DataTableContainer>
    </div>
  );
}
