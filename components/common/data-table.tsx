"use client";

import React from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface DataTableContainerProps {
  children: React.ReactNode;
  className?: string;
}

export function DataTableContainer({
  children,
  className,
}: DataTableContainerProps) {
  return (
    <div className={cn("data-table-container", className)}>{children}</div>
  );
}

interface TableScrollWrapperProps {
  children: React.ReactNode;
  className?: string;
}

export function TableScrollWrapper({
  children,
  className,
}: TableScrollWrapperProps) {
  return (
    <div className={cn("erp-scroll w-full overflow-x-auto", className)}>
      {children}
    </div>
  );
}

export function ErpTable({
  className,
  children,
  ...props
}: React.ComponentProps<"table">) {
  return (
    <table className={cn("data-table", className)} {...props}>
      {children}
    </table>
  );
}

interface TableSortHeaderProps {
  label: string;
  active?: boolean;
  direction?: "asc" | "desc";
  onClick?: () => void;
  align?: "left" | "center" | "right";
  className?: string;
}

export function TableSortHeader({
  label,
  active = false,
  direction = "asc",
  onClick,
  align = "left",
  className,
}: TableSortHeaderProps) {
  const alignClass =
    align === "right"
      ? "justify-end text-right"
      : align === "center"
      ? "justify-center text-center"
      : "justify-start text-left";

  if (!onClick) {
    return (
      <span className={cn("inline-flex items-center gap-1.5", alignClass, className)}>
        {label}
      </span>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group inline-flex w-full cursor-pointer items-center gap-1.5 rounded-xs font-bold uppercase tracking-[0.045em] text-white/95 transition-colors duration-150 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-2 focus-visible:ring-offset-[#1C2024] motion-reduce:transition-none",
        alignClass,
        className
      )}
    >
      <span>{label}</span>
      {active ? (
        direction === "asc" ? (
          <ArrowUp className="h-3.5 w-3.5 text-red-400 shrink-0" />
        ) : (
          <ArrowDown className="h-3.5 w-3.5 text-red-400 shrink-0" />
        )
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 text-white/45 group-hover:text-white/80 shrink-0 transition-colors" />
      )}
    </button>
  );
}

interface TableEmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  colSpan?: number;
}

export function TableEmptyState({
  icon,
  title,
  description,
  action,
  colSpan,
}: TableEmptyStateProps) {
  const content = (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {icon && (
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-400 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-500">
          {icon}
        </div>
      )}
      <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
        {title}
      </p>
      {description && (
        <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
          {description}
        </p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );

  if (colSpan) {
    return (
      <tr>
        <td colSpan={colSpan} className="p-0">
          {content}
        </td>
      </tr>
    );
  }

  return content;
}

interface TablePaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange?: (size: number) => void;
  pageSizeOptions?: number[];
  itemLabel?: string;
  className?: string;
}

function getVisiblePages(currentPage: number, totalPages: number): (number | "ellipsis-left" | "ellipsis-right")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const pages: (number | "ellipsis-left" | "ellipsis-right")[] = [1];

  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) {
    pages.push("ellipsis-left");
  }

  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (end < totalPages - 1) {
    pages.push("ellipsis-right");
  }

  pages.push(totalPages);
  return pages;
}

export function TablePagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  onPageSizeChange,
  pageSizeOptions = [5, 10, 20, 50, 100],
  itemLabel = "records",
  className,
}: TablePaginationProps) {
  const safeTotalPages = Math.max(1, totalPages);
  const safeCurrentPage = Math.min(Math.max(1, currentPage), safeTotalPages);
  const startRecord = totalItems === 0 ? 0 : (safeCurrentPage - 1) * pageSize + 1;
  const endRecord = Math.min(totalItems, safeCurrentPage * pageSize);

  const visiblePages = getVisiblePages(safeCurrentPage, safeTotalPages);

  return (
    <div
      className={cn(
        "flex flex-col gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-[#343A40] dark:bg-[#191C20] sm:flex-row sm:items-center sm:justify-between",
        className
      )}
    >
      {/* Left summary + rows per page */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-start">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Showing{" "}
          <span className="font-semibold text-slate-800 dark:text-slate-100 financial-value">
            {startRecord}–{endRecord}
          </span>{" "}
          of{" "}
          <span className="font-semibold text-slate-800 dark:text-slate-100 financial-value">
            {totalItems}
          </span>{" "}
          {itemLabel}
        </p>

        {onPageSizeChange && (
          <div className="flex items-center gap-2">
            <label
              htmlFor="erp-rows-per-page"
              className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap"
            >
              Rows:
            </label>
            <select
              id="erp-rows-per-page"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-800 outline-none transition-colors duration-150 focus-visible:border-[#A11D20] focus-visible:ring-2 focus-visible:ring-[#A11D20]/20 motion-reduce:transition-none dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-100"
            >
              {pageSizeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Right navigation controls */}
      <div className="flex flex-wrap items-center justify-end gap-1">
        <button
          type="button"
          onClick={() => onPageChange(1)}
          disabled={safeCurrentPage === 1}
          title="First page"
          aria-label="First page"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300 dark:hover:bg-[#252A30]"
        >
          <ChevronsLeft className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage - 1)}
          disabled={safeCurrentPage === 1}
          title="Previous page"
          aria-label="Previous page"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300 dark:hover:bg-[#252A30]"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <div className="mx-0.5 flex items-center gap-1">
          {visiblePages.map((entry) =>
            typeof entry === "string" ? (
              <span
                key={entry}
                className="select-none px-1.5 text-xs text-slate-400 dark:text-slate-500"
              >
                ...
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => onPageChange(entry)}
                aria-current={entry === safeCurrentPage ? "page" : undefined}
                className={cn(
                  "inline-flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg border px-2 text-xs font-medium financial-value transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                  entry === safeCurrentPage
                    ? "border-[#A11D20] bg-[#A11D20] font-semibold text-white shadow-xs dark:border-[#B91C1C] dark:bg-[#B91C1C]"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300 dark:hover:bg-[#252A30]"
                )}
              >
                {entry}
              </button>
            )
          )}
        </div>

        <button
          type="button"
          onClick={() => onPageChange(safeCurrentPage + 1)}
          disabled={safeCurrentPage >= safeTotalPages}
          title="Next page"
          aria-label="Next page"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300 dark:hover:bg-[#252A30]"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => onPageChange(safeTotalPages)}
          disabled={safeCurrentPage >= safeTotalPages}
          title="Last page"
          aria-label="Last page"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors duration-150 hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] disabled:pointer-events-none disabled:opacity-40 motion-reduce:transition-none dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300 dark:hover:bg-[#252A30]"
        >
          <ChevronsRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
