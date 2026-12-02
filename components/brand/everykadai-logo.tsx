"use client";

import React from "react";
import { cn } from "@/lib/utils";

// Official brand asset path
export const BRAND_LOGO_SRC =
  "/images/WhatsApp%20Image%202026-10-28%20at%202.21.10%20PM.jpeg";

export const BRAND_NAME = "EveryKadai";
export const BRAND_TAGLINE = "Every Shop. One Smart Platform.";

// Brand Red sampled directly from the logo: #E6004C
export const BRAND_RED = "#E6004C";
export const BRAND_NAVY = "#0B1B3D";

/**
 * Exact EVERY KADAI wordmark:
 * - "EVERY" in bold geometric uppercase (white on dark theme, deep navy on light theme)
 * - "KADAI" in bold red (#E6004C) exactly matching the logo
 * - Pure, clean, professional text typography without any internal design or cutout.
 */
export function EveryKadaiWordmark({
  theme = "dark",
  size = "md",
  withSpace = true,
  className,
}: {
  theme?: "dark" | "light" | "print";
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  withSpace?: boolean;
  className?: string;
}) {
  const isDark = theme === "dark";
  const isPrint = theme === "print";

  const sizeClasses = {
    xs: "text-xs font-black",
    sm: "text-sm font-black",
    md: "text-base sm:text-lg font-black tracking-tight",
    lg: "text-xl sm:text-2xl font-black tracking-tight",
    xl: "text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight",
  }[size];

  const everyColor = isPrint
    ? "text-black"
    : isDark
    ? "text-white"
    : "text-[#0B1B3D]";

  const kadaiColor = isPrint ? "text-black" : "text-[#E6004C]";

  return (
    <span
      className={cn(
        "inline-flex items-center font-black select-none leading-none tracking-tight font-sans",
        sizeClasses,
        className
      )}
      aria-label="EVERY KADAI"
    >
      <span className={everyColor}>EVERY</span>
      <span className={cn(kadaiColor, withSpace ? "ml-1" : "ml-0.5")}>
        KADAI
      </span>
    </span>
  );
}

/**
 * Brand Tagline: "— Every Shop. One Smart Platform. —"
 */
export function EveryKadaiTagline({
  theme = "dark",
  size = "md",
  withDashes = true,
  className,
}: {
  theme?: "dark" | "light" | "print";
  size?: "xs" | "sm" | "md";
  withDashes?: boolean;
  className?: string;
}) {
  const isDark = theme === "dark";
  const isPrint = theme === "print";

  const sizeClasses = {
    xs: "text-[9px] tracking-wide",
    sm: "text-[10px] sm:text-[11px] tracking-wider",
    md: "text-xs tracking-wider",
  }[size];

  const textColor = isPrint
    ? "text-gray-700"
    : isDark
    ? "text-red-100/85"
    : "text-slate-600";

  return (
    <div
      className={cn(
        "flex items-center gap-1.5 font-medium select-none",
        sizeClasses,
        textColor,
        className
      )}
    >
      {withDashes && (
        <span
          className={cn(
            "h-[1.5px] w-4 sm:w-6 rounded-full shrink-0",
            isDark ? "bg-red-200/70" : "bg-[#991B1B]"
          )}
          aria-hidden="true"
        />
      )}
      <span className="truncate">{BRAND_TAGLINE}</span>
      {withDashes && (
        <span
          className={cn(
            "h-[1.5px] w-4 sm:w-6 rounded-full shrink-0",
            isDark ? "bg-red-200/70" : "bg-[#991B1B]"
          )}
          aria-hidden="true"
        />
      )}
    </div>
  );
}

/**
 * Larger, crisp Logo Icon avatar with high-end border, shadow, and rounded squircle container.
 */
export function EveryKadaiIcon({
  size = "md",
  className,
  priority = false,
}: {
  size?: "sm" | "md" | "lg" | "xl" | "hero";
  className?: string;
  priority?: boolean;
}) {
  const containerSizes = {
    sm: "h-10 w-10 rounded-xl p-0.5",
    md: "h-12 w-12 rounded-xl p-1",
    lg: "h-16 w-16 rounded-2xl p-1.5 shadow-lg",
    xl: "h-20 w-20 rounded-2xl p-2 shadow-xl",
    hero: "h-28 w-28 sm:h-32 sm:w-32 rounded-3xl p-2 sm:p-2.5 shadow-2xl",
  }[size];

  return (
    <div
      className={cn(
        "group relative flex shrink-0 items-center justify-center overflow-hidden bg-white keep-white shadow-md ring-1 ring-white/20 transition-all duration-200 hover:scale-105",
        containerSizes,
        className
      )}
    >
      <img
        src={BRAND_LOGO_SRC}
        alt="EveryKadai Brand Logo"
        className="h-full w-full object-contain"
        loading={priority ? "eager" : "lazy"}
      />
    </div>
  );
}

/**
 * Complete Brand Lockup combining:
 * 1) Sizable logo icon
 * 2) Exact EVERY KADAI wordmark (with red KADAI)
 * 3) Tagline: "Every Shop. One Smart Platform."
 */
export function EveryKadaiBrandLockup({
  theme = "dark",
  size = "md",
  collapsed = false,
  showTagline = true,
  className,
}: {
  theme?: "dark" | "light" | "print";
  size?: "sm" | "md" | "lg" | "hero";
  collapsed?: boolean;
  showTagline?: boolean;
  className?: string;
}) {
  if (collapsed) {
    return (
      <div
        className={cn("flex items-center justify-center", className)}
        title={`${BRAND_NAME} - ${BRAND_TAGLINE}`}
      >
        <EveryKadaiIcon size="lg" />
      </div>
    );
  }

  if (size === "hero") {
    return (
      <div className={cn("flex flex-col items-center text-center", className)}>
        <div className="relative mb-4">
          <div className="absolute -inset-4 rounded-full bg-gradient-to-r from-[#991B1B]/20 via-[#E6004C]/15 to-[#991B1B]/20 blur-xl" />
          <EveryKadaiIcon size="hero" priority className="relative ring-1 ring-red-200 shadow-xl" />
        </div>
        <EveryKadaiWordmark theme={theme} size="xl" />
        {showTagline && (
          <div className="mt-2.5">
            <EveryKadaiTagline theme={theme} size="md" withDashes />
          </div>
        )}
      </div>
    );
  }

  const iconSize = {
    sm: "sm" as const,
    md: "lg" as const,
    lg: "xl" as const,
  }[size];

  const wordmarkSize = {
    sm: "sm" as const,
    md: "md" as const,
    lg: "lg" as const,
  }[size];

  const taglineSize = {
    sm: "xs" as const,
    md: "sm" as const,
    lg: "sm" as const,
  }[size];

  return (
    <div className={cn("flex items-center gap-3.5 min-w-0", className)}>
      <EveryKadaiIcon size={iconSize} />

      <div className="min-w-0 flex-1">
        <EveryKadaiWordmark theme={theme} size={wordmarkSize} />

        {showTagline && (
          <p
            className={cn(
              "truncate font-medium mt-0.5",
              theme === "dark" ? "text-red-100/80" : "text-slate-500",
              taglineSize === "xs" ? "text-[10px]" : "text-[11px]"
            )}
          >
            {BRAND_TAGLINE}
          </p>
        )}
      </div>
    </div>
  );
}

