"use client";

import { useMemo, useState } from "react";
import { CreditCard, Layers, Smartphone, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

interface PaymentAnalyticsCardProps {
  cashAmount: number;
  upiAmount: number;
  cardAmount: number;
  otherAmount?: number;
}

interface ChannelItem {
  id: "cash" | "upi" | "card" | "other";
  label: string;
  amount: number;
  percent: number;
  stroke: string;
  barClass: string;
  iconBoxClass: string;
  percentTextClass: string;
  icon: typeof Wallet;
}

function formatINR(value: number): string {
  return `₹${value.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function PaymentAnalyticsCard({
  cashAmount,
  upiAmount,
  cardAmount,
  otherAmount = 0,
}: PaymentAnalyticsCardProps) {
  const [hoveredChannel, setHoveredChannel] = useState<string | null>(null);

  const totalCollected = Math.max(
    0,
    cashAmount + upiAmount + cardAmount + otherAmount
  );

  const channels = useMemo<ChannelItem[]>(() => {
    const base: ChannelItem[] = [
      {
        id: "cash",
        label: "Cash",
        amount: cashAmount,
        percent: totalCollected > 0 ? (cashAmount / totalCollected) * 100 : 0,
        stroke: "#10B981",
        barClass: "bg-emerald-500",
        iconBoxClass:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300",
        percentTextClass: "text-emerald-700 dark:text-emerald-400",
        icon: Wallet,
      },
      {
        id: "upi",
        label: "UPI",
        amount: upiAmount,
        percent: totalCollected > 0 ? (upiAmount / totalCollected) * 100 : 0,
        stroke: "#3B82F6",
        barClass: "bg-blue-500",
        iconBoxClass:
          "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300",
        percentTextClass: "text-blue-700 dark:text-blue-400",
        icon: Smartphone,
      },
      {
        id: "card",
        label: "Card",
        amount: cardAmount,
        percent: totalCollected > 0 ? (cardAmount / totalCollected) * 100 : 0,
        stroke: "#8B5CF6",
        barClass: "bg-violet-500",
        iconBoxClass:
          "border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-900/60 dark:bg-violet-950/50 dark:text-violet-300",
        percentTextClass: "text-violet-700 dark:text-violet-400",
        icon: CreditCard,
      },
    ];

    if (otherAmount > 0.009) {
      base.push({
        id: "other",
        label: "Other",
        amount: otherAmount,
        percent: totalCollected > 0 ? (otherAmount / totalCollected) * 100 : 0,
        stroke: "#991B1B",
        barClass: "bg-[#991B1B] dark:bg-red-500",
        iconBoxClass:
          "border-red-200 bg-red-50 text-[#991B1B] dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300",
        percentTextClass: "text-[#991B1B] dark:text-red-400",
        icon: Layers,
      });
    }

    return base;
  }, [cashAmount, upiAmount, cardAmount, otherAmount, totalCollected]);

  // Balanced donut geometry matched cleanly across desktop and laptop widths
  const SIZE = 138;
  const CENTER = SIZE / 2;
  const RADIUS = 49;
  const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  const segments = useMemo(() => {
    if (totalCollected <= 0) return [];
    let accumulatedLength = 0;

    return channels
      .filter((c) => c.amount > 0)
      .map((channel) => {
        const segLength = (channel.amount / totalCollected) * CIRCUMFERENCE;
        const segment = {
          ...channel,
          segLength,
          offset: -accumulatedLength,
        };
        accumulatedLength += segLength;
        return segment;
      });
  }, [channels, totalCollected, CIRCUMFERENCE]);

  const activeChannel =
    channels.find((c) => c.id === hoveredChannel) ?? null;

  return (
    <section className="stat-card-erp animate-dashboard-enter flex h-full flex-col overflow-hidden">
      {/* Header */}
      <div className="flex flex-col gap-2 border-b border-slate-200/80 px-5 py-3.5 dark:border-[#343A40] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Payment Analytics (Today)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Channel breakdown of today&apos;s settled collections
          </p>
        </div>

        <span className="inline-flex w-fit shrink-0 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-bold text-[#991B1B] financial-value dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
          Total: {formatINR(totalCollected)}
        </span>
      </div>

      {/* Body: Balanced Donut + Channel Progress Legend */}
      <div className="flex flex-1 flex-col justify-center gap-3.5 px-4 py-4 sm:flex-row sm:items-center 2xl:gap-4 2xl:px-5">
        {/* Compact Interactive Donut Chart */}
        <div className="flex shrink-0 flex-col items-center">
          <div className="relative flex items-center justify-center">
            <svg
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              role="img"
              aria-label="Today's payment method distribution donut chart"
            >
              {/* Base track */}
              <circle
                cx={CENTER}
                cy={CENTER}
                r={RADIUS}
                fill="transparent"
                strokeWidth={16}
                className="stroke-slate-100 dark:stroke-[#252A30]"
              />

              {/* Segments */}
              {segments.map((seg) => {
                const isDimmed =
                  hoveredChannel !== null && hoveredChannel !== seg.id;
                const isSelected = hoveredChannel === seg.id;
                return (
                  <circle
                    key={seg.id}
                    cx={CENTER}
                    cy={CENTER}
                    r={RADIUS}
                    fill="transparent"
                    stroke={seg.stroke}
                    strokeWidth={isSelected ? 19 : 16}
                    strokeDasharray={`${seg.segLength} ${CIRCUMFERENCE}`}
                    strokeDashoffset={seg.offset}
                    transform={`rotate(-90 ${CENTER} ${CENTER})`}
                    opacity={isDimmed ? 0.35 : 1}
                    onMouseEnter={() => setHoveredChannel(seg.id)}
                    onMouseLeave={() => setHoveredChannel(null)}
                    className="cursor-pointer transition-all duration-150"
                  />
                );
              })}
            </svg>

            {/* Center Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
              <span className="text-[9.5px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {activeChannel ? activeChannel.label : "Collected"}
              </span>
              <span className="mt-0.5 max-w-[78px] truncate text-[13.5px] font-extrabold text-slate-900 dark:text-white financial-value">
                {activeChannel
                  ? `₹${Math.round(activeChannel.amount).toLocaleString(
                      "en-IN"
                    )}`
                  : `₹${Math.round(totalCollected).toLocaleString("en-IN")}`}
              </span>
              <span
                className={cn(
                  "text-[10px] font-bold financial-value",
                  activeChannel
                    ? activeChannel.percentTextClass
                    : "text-slate-400 dark:text-slate-500"
                )}
              >
                {activeChannel
                  ? `${activeChannel.percent.toFixed(1)}%`
                  : totalCollected > 0
                  ? "100% Share"
                  : "0 bills"}
              </span>
            </div>
          </div>
        </div>

        {/* Channel Breakdown Rows */}
        <div className="min-w-0 flex-1 space-y-2">
          {channels.map((channel) => {
            const Icon = channel.icon;
            const isHighlighted = hoveredChannel === channel.id;

            return (
              <div
                key={channel.id}
                onMouseEnter={() => setHoveredChannel(channel.id)}
                onMouseLeave={() => setHoveredChannel(null)}
                className={cn(
                  "cursor-default rounded-lg border px-2.5 py-2 transition-all duration-150 sm:px-3",
                  isHighlighted
                    ? "border-slate-300 bg-slate-50 shadow-2xs dark:border-slate-600 dark:bg-[#252A30]"
                    : "border-slate-200/80 bg-slate-50/60 dark:border-[#343A40] dark:bg-[#252A30]/60"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border",
                        channel.iconBoxClass
                      )}
                    >
                      <Icon size={13} />
                    </span>
                    <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-100">
                      {channel.label}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-baseline gap-1.5 financial-value sm:gap-2">
                    <span className="text-right text-xs font-bold text-slate-900 dark:text-white sm:text-[13px]">
                      {formatINR(channel.amount)}
                    </span>
                    <span
                      className={cn(
                        "min-w-[38px] text-right text-[11px] font-bold sm:min-w-[42px]",
                        channel.percentTextClass
                      )}
                    >
                      {channel.percent.toFixed(1)}%
                    </span>
                  </div>
                </div>

                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-[#343A40]">
                  <div
                    className={cn(
                      "animate-bar-fill h-full rounded-full transition-all duration-200",
                      channel.barClass
                    )}
                    style={{ width: `${Math.min(100, channel.percent)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
