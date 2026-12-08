"use client";

import React, { useEffect, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  ChevronRight,
  Download,
  Printer,
  RotateCcw,
} from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  REPORT_DATE_PRESETS,
  type ReportDatePreset,
  type ReportDateRangeFilter,
} from "@/features/reports/report-filters";
import { triggerReportPrint } from "@/features/reports/report-export";
import { useFeatureEnabled } from "@/hooks/use-feature";
import { usePermission } from "@/hooks/use-permission";
import { useBillingStore } from "@/stores/billing.store";
import { useMenuStore } from "@/stores/menu.store";
import { useInventoryStore } from "@/stores/inventory.store";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

/** Hydrates all read-only POS stores required across Reports routes. */
export function useReportDataSources() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const bills = useBillingStore((state) => state.bills);
  const billsLoaded = useBillingStore((state) => state.billsLoaded);
  const loadBills = useBillingStore((state) => state.loadBills);

  const menuItems = useMenuStore((state) => state.menuItems);
  const categories = useMenuStore((state) => state.categories);
  const menuLoaded = useMenuStore((state) => state.menuLoaded);
  const loadMenu = useMenuStore((state) => state.loadMenu);

  const ingredients = useInventoryStore((state) => state.ingredients);
  const history = useInventoryStore((state) => state.history);
  const inventoryLoaded = useInventoryStore((state) => state.loaded);
  const loadInventory = useInventoryStore((state) => state.loadInventory);

  useEffect(() => {
    if (!billsLoaded) loadBills();
    if (!menuLoaded) loadMenu();
    if (!inventoryLoaded) loadInventory();
  }, [
    billsLoaded,
    loadBills,
    menuLoaded,
    loadMenu,
    inventoryLoaded,
    loadInventory,
  ]);

  return {
    isClient,
    bills,
    menuItems,
    categories,
    ingredients,
    history,
  };
}

type ReportPageHeaderProps = {
  title: string;
  description: string;
  icon: React.ReactNode;
  breadcrumbLabel?: string;
  onExportCsv?: () => void;
  exportDisabled?: boolean;
  showBackToDashboard?: boolean;
};

export function ReportPageHeader({
  title,
  description,
  icon,
  breadcrumbLabel,
  onExportCsv,
  exportDisabled = false,
  showBackToDashboard = true,
}: ReportPageHeaderProps) {
  const canExportReports = usePermission("reports.export");
  const canPrintReports = usePermission("reports.print");
  const csvExportEnabled = useFeatureEnabled("csv_export");
  const pdfExportEnabled = useFeatureEnabled("pdf_export");

  return (
    <div className="space-y-2.5">
      {showBackToDashboard && (
        <nav
          aria-label="Breadcrumb"
          className="report-no-print flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
        >
          <Link
            href="/reports"
            className="inline-flex items-center gap-1 font-semibold text-[#A11D20] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:text-red-400"
          >
            <ArrowLeft size={12} />
            <span>Reports &amp; Analytics</span>
          </Link>
          {breadcrumbLabel && (
            <>
              <ChevronRight size={12} className="text-slate-400" />
              <span className="font-medium text-slate-700 dark:text-slate-200">
                {breadcrumbLabel}
              </span>
            </>
          )}
        </nav>
      )}

      <PageHeader
        title={title}
        description={description}
        icon={icon}
        className="pb-3.5"
        actions={
          <div className="report-no-print flex flex-wrap items-center gap-2">
            {onExportCsv && canExportReports && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={exportDisabled || !csvExportEnabled}
                title={
                  !csvExportEnabled
                    ? "CSV export is disabled by Super Admin"
                    : undefined
                }
                onClick={onExportCsv}
                className="h-9 gap-1.5 px-3.5 text-xs font-semibold focus-visible:ring-[#A11D20]"
              >
                <Download size={14} />
                <span>
                  {csvExportEnabled ? "Export CSV" : "CSV Disabled"}
                </span>
              </Button>
            )}

            {!pdfExportEnabled && (
              <span
                title="PDF export is disabled by Super Admin"
                className="inline-flex h-9 items-center rounded-md border border-dashed border-slate-200 px-2.5 text-[11px] font-medium text-slate-400 dark:border-[#343A40] dark:text-slate-500"
              >
                PDF Export Disabled
              </span>
            )}

            {canPrintReports && (
              <Button
                type="button"
                size="sm"
                onClick={triggerReportPrint}
                className="h-9 gap-1.5 bg-[#A11D20] px-3.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#7A1216] focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
              >
                <Printer size={14} />
                <span>Print Report</span>
              </Button>
            )}
          </div>
        }
      />
    </div>
  );
}

type ReportFilterBarProps = {
  dateRange?: ReportDateRangeFilter;
  onDateRangeChange?: (next: ReportDateRangeFilter) => void;
  defaultPreset?: ReportDatePreset;
  onResetFilters?: () => void;
  hasActiveFilters?: boolean;
  summaryText?: string;
  children?: React.ReactNode;
};

export function ReportFilterBar({
  dateRange,
  onDateRangeChange,
  onResetFilters,
  hasActiveFilters = false,
  summaryText,
  children,
}: ReportFilterBarProps) {
  return (
    <div className="stat-card-erp report-no-print space-y-3 p-3.5 sm:p-4">
      {dateRange && onDateRangeChange && (
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <Calendar
                size={14}
                className="text-[#A11D20] dark:text-red-400"
              />
              <span>Period:</span>
            </span>
            {REPORT_DATE_PRESETS.map((preset) => {
              const active = dateRange.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() =>
                    onDateRangeChange({ ...dateRange, preset: preset.id })
                  }
                  className={cn(
                    "cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                    active
                      ? "border-[#A11D20] bg-[#A11D20] text-white shadow-xs dark:border-[#B91C1C] dark:bg-[#B91C1C]"
                      : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50/60 hover:text-[#A11D20] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200 dark:hover:border-red-900/50 dark:hover:text-red-400"
                  )}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>

          {dateRange.preset === "custom" && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs dark:border-[#343A40] dark:bg-[#141619]">
              <label className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                <span>From:</span>
                <Input
                  type="date"
                  value={dateRange.startDate}
                  onChange={(e) =>
                    onDateRangeChange({
                      ...dateRange,
                      startDate: e.target.value,
                    })
                  }
                  aria-label="Report start date"
                  className="h-8 w-36 bg-white text-xs focus-visible:border-[#A11D20] dark:bg-[#1E2226]"
                />
              </label>
              <label className="flex items-center gap-1.5 font-medium text-slate-600 dark:text-slate-400">
                <span>To:</span>
                <Input
                  type="date"
                  value={dateRange.endDate}
                  onChange={(e) =>
                    onDateRangeChange({
                      ...dateRange,
                      endDate: e.target.value,
                    })
                  }
                  aria-label="Report end date"
                  className="h-8 w-36 bg-white text-xs focus-visible:border-[#A11D20] dark:bg-[#1E2226]"
                />
              </label>
            </div>
          )}
        </div>
      )}

      {children && <div>{children}</div>}

      {(summaryText || (onResetFilters && hasActiveFilters)) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-xs dark:border-[#343A40]">
          <span className="text-slate-600 dark:text-slate-400 financial-value">
            {summaryText}
          </span>

          {onResetFilters && hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-7 gap-1 px-2 text-xs font-semibold text-[#A11D20] hover:bg-red-50 focus-visible:ring-[#A11D20] dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <RotateCcw size={12} />
              <span>Reset Filters</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
