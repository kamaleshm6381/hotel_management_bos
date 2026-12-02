"use client";

import React from "react";
import { cn } from "@/lib/utils";

type StatusVariant =
  | "Paid"
  | "Pending"
  | "Cancelled"
  | "In Stock"
  | "Low Stock"
  | "Out of Stock"
  | "Available"
  | "Unavailable"
  | "Stock In"
  | "Stock Out"
  | "Cash"
  | "UPI"
  | "Card"
  | "Split"
  | string;

interface StatusBadgeProps {
  status: StatusVariant;
  showDot?: boolean;
  size?: "xs" | "sm";
  className?: string;
}

const STATUS_STYLE_MAP: Record<
  string,
  { badge: string; dot: string }
> = {
  Paid: {
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  "In Stock": {
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  Available: {
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  "Stock In": {
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  "Stock Restored": {
    badge:
      "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  Pending: {
    badge:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  "Low Stock": {
    badge:
      "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300",
    dot: "bg-amber-500",
  },
  Cancelled: {
    badge:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
    dot: "bg-red-500",
  },
  "Out of Stock": {
    badge:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
    dot: "bg-red-500",
  },
  Unavailable: {
    badge:
      "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300",
    dot: "bg-rose-500",
  },
  "Stock Out": {
    badge:
      "border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
    dot: "bg-red-500",
  },
  Cash: {
    badge:
      "border-emerald-200/80 bg-emerald-50/70 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  UPI: {
    badge:
      "border-blue-200/80 bg-blue-50/80 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  Card: {
    badge:
      "border-violet-200/80 bg-violet-50/80 text-violet-700 dark:border-violet-900/50 dark:bg-violet-950/40 dark:text-violet-300",
    dot: "bg-violet-500",
  },
  Split: {
    badge:
      "border-red-200/80 bg-red-50/80 text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300",
    dot: "bg-[#991B1B] dark:bg-red-400",
  },
};

const DEFAULT_STYLE = {
  badge:
    "border-slate-200 bg-slate-100 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300",
  dot: "bg-slate-400",
};

export function StatusBadge({
  status,
  showDot = true,
  size = "sm",
  className,
}: StatusBadgeProps) {
  const styles = STATUS_STYLE_MAP[status] ?? DEFAULT_STYLE;

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-semibold whitespace-nowrap",
        size === "xs" ? "px-2 py-0.5 text-[10.5px]" : "px-2.5 py-0.5 text-[11px]",
        styles.badge,
        className
      )}
    >
      {showDot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full shrink-0", styles.dot)}
          aria-hidden="true"
        />
      )}
      <span>{status}</span>
    </span>
  );
}
