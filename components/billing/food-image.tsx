"use client";

import { useState } from "react";
import { UtensilsCrossed } from "lucide-react";

import { cn } from "@/lib/utils";

type FoodImageProps = {
  src?: string;
  alt: string;
  variant?: "card" | "table" | "preview";
  muted?: boolean;
  priority?: boolean;
  className?: string;
};

/**
 * Reusable restaurant dish image frame with lazy loading and an explicit,
 * broken-icon-free fallback placeholder when an image is absent or fails to load.
 */
export function FoodImage({
  src,
  alt,
  variant = "card",
  muted = false,
  priority = false,
  className,
}: FoodImageProps) {
  const normalizedSrc = typeof src === "string" ? src.trim() : "";
  const [failedSrc, setFailedSrc] = useState<string | null>(null);

  const showImage = Boolean(normalizedSrc) && failedSrc !== normalizedSrc;

  return (
    <div
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden bg-slate-100/90 text-slate-400 dark:bg-[#252A30] dark:text-slate-500",
        className
      )}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={normalizedSrc}
          alt={alt}
          loading={priority ? "eager" : "lazy"}
          decoding="async"
          onError={() => setFailedSrc(normalizedSrc)}
          className={cn(
            "h-full w-full object-cover transition-transform duration-200 motion-reduce:transform-none motion-reduce:transition-none",
            muted && "grayscale-[65%] contrast-90 opacity-75"
          )}
        />
      ) : (
        <div
          className={cn(
            "flex flex-col items-center justify-center gap-1 select-none",
            muted && "opacity-70"
          )}
        >
          <span
            className={cn(
              "flex items-center justify-center rounded-lg border border-slate-200/80 bg-white/80 text-slate-400 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-500",
              variant === "table"
                ? "h-6 w-6"
                : variant === "preview"
                ? "h-8 w-8"
                : "h-9 w-9"
            )}
          >
            <UtensilsCrossed
              size={variant === "table" ? 13 : variant === "preview" ? 15 : 16}
              aria-hidden="true"
            />
          </span>
          {variant !== "table" && (
            <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500">
              No photo
            </span>
          )}
        </div>
      )}
    </div>
  );
}
