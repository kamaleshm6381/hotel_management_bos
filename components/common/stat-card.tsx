"use client";

import React from "react";
import { type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type StatTone =
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "neutral";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: StatTone;
  footer?: React.ReactNode;
  onClick?: () => void;
  active?: boolean;
  className?: string;
}

const toneClasses: Record<
  StatTone,
  { iconBox: string; valueColor: string; activeBorder: string }
> = {
  brand: {
    iconBox:
      "border-red-200/80 bg-red-50 text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400",
    valueColor: "text-slate-900 dark:text-white",
    activeBorder:
      "border-[#991B1B] ring-2 ring-[#991B1B]/15 dark:border-red-500",
  },
  success: {
    iconBox:
      "border-emerald-200/80 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400",
    valueColor: "text-slate-900 dark:text-white",
    activeBorder:
      "border-emerald-500 ring-2 ring-emerald-500/15 dark:border-emerald-400",
  },
  warning: {
    iconBox:
      "border-amber-200/80 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400",
    valueColor: "text-slate-900 dark:text-white",
    activeBorder:
      "border-amber-500 ring-2 ring-amber-500/15 dark:border-amber-400",
  },
  danger: {
    iconBox:
      "border-red-200/80 bg-red-50 text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400",
    valueColor: "text-red-600 dark:text-red-400",
    activeBorder:
      "border-red-500 ring-2 ring-red-500/15 dark:border-red-400",
  },
  info: {
    iconBox:
      "border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400",
    valueColor: "text-slate-900 dark:text-white",
    activeBorder:
      "border-blue-500 ring-2 ring-blue-500/15 dark:border-blue-400",
  },
  neutral: {
    iconBox:
      "border-slate-200 bg-slate-50 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300",
    valueColor: "text-slate-900 dark:text-white",
    activeBorder:
      "border-slate-400 ring-2 ring-slate-400/15 dark:border-slate-500",
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  tone = "brand",
  footer,
  onClick,
  active = false,
  className,
}: StatCardProps) {
  const styles = toneClasses[tone];
  const Comp = onClick ? "button" : "div";

  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={cn(
        "stat-card-erp flex h-full min-h-[120px] w-full flex-col justify-between border-[var(--sa-border)] bg-[var(--sa-surface-card)] p-4 sm:p-5 text-left motion-reduce:transform-none motion-reduce:transition-none",
        onClick &&
          "cursor-pointer hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-1",
        active && styles.activeBorder,
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.06em] text-[var(--sa-text-secondary)] truncate">
            {title}
          </p>
          <p
            className={cn(
              "text-[28px] sm:text-[30px] font-semibold tracking-tight leading-none financial-value truncate",
              styles.valueColor
            )}
          >
            {value}
          </p>
        </div>

        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-transform duration-150 motion-reduce:transition-none",
            styles.iconBox
          )}
        >
          <Icon className="h-[18px] w-[18px]" />
        </div>
      </div>

      {(subtitle || footer) && (
        <div className="mt-3.5 pt-2.5 border-t border-[var(--sa-border)]/70">
          {footer ? (
            footer
          ) : (
            <p className="text-xs text-[var(--sa-text-secondary)] truncate">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </Comp>
  );
}
