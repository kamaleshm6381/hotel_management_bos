"use client";

import { useSyncExternalStore } from "react";
import { Info } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { SettingsSectionCard } from "@/components/settings/settings-section-shell";

const emptySubscribe = () => () => {};

export function AboutSystemSection() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const reducedMotionSystem =
    isClient &&
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

  const infoItems = [
    {
      label: "Platform",
      value: "EveryKadai Restaurant POS",
      sub: "Every Shop. One Smart Platform.",
    },
    {
      label: "Currency",
      value: "Indian Rupee (₹)",
      sub: "Standard INR formatting",
    },
    {
      label: "Storage Mode",
      value: "Local Browser Storage",
      sub: "localStorage persistence",
    },
    {
      label: "Application Version",
      value: "1.0.0",
      sub: "Frontend POS Release",
      tabular: true,
    },
    {
      label: "Company",
      value: "Code Blaza Technology",
      sub: "Product Engineering & Support",
    },
    {
      label: "Motion Accessibility",
      value: reducedMotionSystem ? "Reduced Motion Active" : "Standard Motion",
      sub: "Honors OS prefers-reduced-motion",
    },
  ];

  return (
    <SettingsSectionCard
      title="About & System Information"
      description="Platform identity, currency defaults, storage architecture, and vendor information."
      icon={<Info size={17} />}
      badge={<Badge variant="brand">EveryKadai POS</Badge>}
    >
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs sm:grid-cols-2 lg:grid-cols-3 dark:border-[#343A40] dark:bg-[#141619]">
        {infoItems.map((item) => (
          <div
            key={item.label}
            className="rounded-lg border border-slate-200/75 bg-white p-3.5 dark:border-[#343A40] dark:bg-[#1E2226]"
          >
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              {item.label}
            </p>
            <p
              className={`mt-1 text-sm font-bold text-slate-900 dark:text-white ${
                item.tabular ? "financial-value" : ""
              }`}
            >
              {item.value}
            </p>
            <p className="mt-0.5 text-[11.5px] text-slate-500 dark:text-slate-400">
              {item.sub}
            </p>
          </div>
        ))}
      </div>
    </SettingsSectionCard>
  );
}
