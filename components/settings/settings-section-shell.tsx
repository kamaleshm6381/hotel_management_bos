"use client";

import React from "react";
import { HelpCircle, Info } from "lucide-react";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

type SettingsSectionCardProps = {
  title: string;
  description: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  isDirty?: boolean;
  children: React.ReactNode;
  className?: string;
};

export function SettingsSectionCard({
  title,
  description,
  icon,
  badge,
  isDirty = false,
  children,
  className,
}: SettingsSectionCardProps) {
  return (
    <Card className={cn("stat-card-erp gap-0 overflow-hidden py-0", className)}>
      <CardHeader className="border-b border-slate-200/80 px-5 py-4 dark:border-[#343A40]">
        <div className="flex flex-wrap items-start justify-between gap-2.5">
          <div className="flex min-w-0 items-start gap-2.5">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              {icon}
            </div>
            <div className="min-w-0">
              <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                {title}
              </CardTitle>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {isDirty && (
              <Badge variant="warning" className="font-semibold">
                Modified
              </Badge>
            )}
            {badge}
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-5 p-5">{children}</CardContent>
    </Card>
  );
}

type SettingsFieldLabelProps = {
  htmlFor: string;
  label: string;
  tooltip?: string;
};

export function SettingsFieldLabel({
  htmlFor,
  label,
  tooltip,
}: SettingsFieldLabelProps) {
  return (
    <div className="flex items-center gap-1.5">
      <Label htmlFor={htmlFor} className="text-xs font-semibold">
        {label}
      </Label>
      {tooltip && (
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`Help for ${label}`}
              className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-slate-400 transition-colors hover:text-[#A11D20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:text-slate-500 dark:hover:text-red-400"
            >
              <HelpCircle size={13} />
            </button>
          </TooltipTrigger>
          <TooltipContent className="max-w-[240px] leading-snug">
            {tooltip}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  );
}

type SettingsToggleRowProps = {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
  badgeText?: string;
};

export function SettingsToggleRow({
  id,
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
  badgeText,
}: SettingsToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-xl border border-slate-200/90 bg-slate-50/70 px-4 py-3 transition-colors duration-150 hover:border-slate-300 motion-reduce:transition-none dark:border-[#343A40] dark:bg-[#141619] dark:hover:border-[#49515A]">
      <label htmlFor={id} className="min-w-0 flex-1 cursor-pointer">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-slate-900 dark:text-white">
            {label}
          </span>
          {badgeText && (
            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300">
              {badgeText}
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {description}
        </p>
      </label>

      <Switch
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        disabled={disabled}
        className="shrink-0 data-checked:bg-[#A11D20] data-[state=checked]:bg-[#A11D20] focus-visible:ring-[#A11D20]/30 dark:data-checked:bg-[#B91C1C] dark:data-[state=checked]:bg-[#B91C1C]"
      />
    </div>
  );
}

type SettingsNoticeBannerProps = {
  tone?: "info" | "warning" | "danger";
  title: string;
  description: string;
};

export function SettingsNoticeBanner({
  tone = "info",
  title,
  description,
}: SettingsNoticeBannerProps) {
  const styles =
    tone === "danger"
      ? "border-red-200 bg-red-50/75 text-red-900 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200"
      : tone === "warning"
      ? "border-amber-200 bg-amber-50/75 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200"
      : "border-slate-200 bg-slate-50/90 text-slate-800 dark:border-[#343A40] dark:bg-[#141619] dark:text-slate-200";

  const iconColor =
    tone === "danger"
      ? "text-red-600 dark:text-red-400"
      : tone === "warning"
      ? "text-amber-600 dark:text-amber-400"
      : "text-[#A11D20] dark:text-red-400";

  return (
    <div
      className={cn(
        "flex items-start gap-3 rounded-xl border px-4 py-3 text-xs",
        styles
      )}
    >
      <Info size={16} className={cn("mt-0.5 shrink-0", iconColor)} />
      <div className="min-w-0 space-y-0.5 leading-relaxed">
        <p className="font-bold">{title}</p>
        <p className="opacity-90">{description}</p>
      </div>
    </div>
  );
}
