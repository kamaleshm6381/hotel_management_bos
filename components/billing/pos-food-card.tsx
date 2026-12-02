"use client";

import type React from "react";
import { Ban, Check, Plus } from "lucide-react";

import type { FoodItem } from "@/features/billing/menu.types";
import { resolveFoodImageUrl } from "@/features/billing/menu-images";
import { FoodImage } from "@/components/billing/food-image";
import { cn } from "@/lib/utils";

type PosFoodCardProps = {
  item: FoodItem;
  inCartQty: number;
  isJustAdded: boolean;
  onAdd: (
    item: { id: number; name: string; price: number; category: string },
    event: React.MouseEvent<HTMLButtonElement>
  ) => void;
};

function formatInrPrice(amount: number): string {
  return `₹${amount.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Image-based POS dish card displaying 4:3 food imagery, category/availability badges,
 * dish title, tabular INR price, cart quantity feedback, and one-tap Add trigger.
 */
export function PosFoodCard({
  item,
  inCartQty,
  isJustAdded,
  onAdd,
}: PosFoodCardProps) {
  const isAvailable = item.available;
  const formattedPrice = formatInrPrice(item.price);
  const resolvedImage = resolveFoodImageUrl(item);

  return (
    <button
      type="button"
      disabled={!isAvailable}
      aria-disabled={!isAvailable}
      aria-label={
        isAvailable
          ? inCartQty > 0
            ? `Add one more ${item.name} (${formattedPrice}), currently ${inCartQty} in bill`
            : `Add ${item.name} (${formattedPrice}) to bill`
          : `${item.name} is unavailable and cannot be added`
      }
      onClick={(event) => {
        if (!isAvailable) return;
        onAdd(
          {
            id: item.id,
            name: item.name,
            price: item.price,
            category: item.category,
          },
          event
        );
      }}
      onKeyDown={(event) => {
        if (!isAvailable && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
        }
      }}
      className={cn(
        "group relative flex h-full min-w-0 flex-col justify-between overflow-hidden rounded-xl border p-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-1 motion-reduce:transform-none motion-reduce:transition-none",
        !isAvailable
          ? "cursor-not-allowed border-slate-200/85 bg-slate-50/90 opacity-75 dark:border-[#343A40]/75 dark:bg-[#191C20]/85"
          : isJustAdded
          ? "cursor-pointer border-[#A11D20] bg-red-50/85 shadow-sm ring-2 ring-[#A11D20]/25 active:scale-[0.985] dark:border-red-500 dark:bg-red-950/35"
          : inCartQty > 0
          ? "cursor-pointer border-[#A11D20]/60 bg-red-50/25 shadow-card ring-1 ring-[#A11D20]/15 hover:-translate-y-0.5 hover:border-[#A11D20] hover:shadow-card-hover active:translate-y-0 active:scale-[0.985] active:bg-red-50/65 dark:border-red-500/60 dark:bg-red-950/20 dark:ring-red-500/20 dark:hover:border-red-400 dark:active:bg-red-950/35"
          : "cursor-pointer border-slate-200/90 bg-white shadow-card hover:-translate-y-0.5 hover:border-[#A11D20]/65 hover:shadow-card-hover active:translate-y-0 active:scale-[0.985] active:border-[#A11D20] active:bg-red-50/45 dark:border-[#343A40] dark:bg-[#1E2226] dark:hover:border-red-500/60 dark:active:bg-red-950/25"
      )}
    >
      {/* Top 4:3 Dish Image + Subtle Overlaid Badges */}
      <div className="relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-slate-200/70 dark:border-[#343A40]/80">
        <FoodImage
          src={resolvedImage}
          alt={item.name}
          variant="card"
          muted={!isAvailable}
          className={cn(
            "h-full w-full",
            isAvailable &&
              "group-hover:[&_img]:scale-[1.03]"
          )}
        />

        {/* Category Badge (Top-Left) */}
        <span className="absolute left-1.5 top-1.5 max-w-[54%] truncate rounded-md border border-slate-200/80 bg-white/92 px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-slate-700 shadow-2xs backdrop-blur-[2px] dark:border-[#343A40] dark:bg-[#141619]/90 dark:text-slate-200">
          {item.category}
        </span>

        {/* Availability / Cart Quantity Badge (Top-Right) */}
        <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
          {!isAvailable ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-300/90 bg-white/95 px-1.5 py-0.5 text-[9.5px] font-bold text-slate-700 shadow-2xs backdrop-blur-[2px] dark:border-[#3F4750] dark:bg-[#141619]/95 dark:text-slate-200">
              <Ban className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              <span>Unavailable</span>
            </span>
          ) : (
            <>
              {isJustAdded && (
                <span className="inline-flex items-center rounded-full bg-[#A11D20] px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs dark:bg-[#B91C1C]">
                  +1
                </span>
              )}
              {inCartQty > 0 ? (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-red-200 bg-white/95 px-1.5 py-0.5 text-[10px] font-bold text-[#A11D20] shadow-2xs backdrop-blur-[2px] financial-value dark:border-red-800 dark:bg-[#141619]/95 dark:text-red-300">
                  <Check className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                  <span>×{inCartQty}</span>
                </span>
              ) : !isJustAdded ? (
                <span
                  className="inline-flex items-center gap-0.5 rounded-full border border-emerald-200/90 bg-white/95 px-1.5 py-0.5 text-[9.5px] font-semibold text-emerald-700 shadow-2xs backdrop-blur-[2px] dark:border-emerald-900/60 dark:bg-[#141619]/95 dark:text-emerald-300"
                  title="Available for billing"
                >
                  <Check className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                  <span>Avail</span>
                </span>
              ) : null}
            </>
          )}
        </div>
      </div>

      {/* Middle + Bottom Content */}
      <div className="flex flex-1 flex-col justify-between px-0.5 pt-2">
        <p
          title={item.name}
          className={cn(
            "min-h-[2.3rem] line-clamp-2 text-[13px] font-semibold leading-snug sm:text-[13.5px]",
            isAvailable
              ? "text-slate-900 dark:text-white"
              : "text-slate-500 line-through decoration-slate-400/70 dark:text-slate-400"
          )}
        >
          {item.name}
        </p>

        <div className="mt-2 flex items-center justify-between gap-1.5 border-t border-slate-100 pt-2 dark:border-[#343A40]/70">
          <span
            className={cn(
              "text-sm font-bold financial-value sm:text-[15px]",
              isAvailable
                ? "text-slate-900 dark:text-white"
                : "text-slate-500 dark:text-slate-400"
            )}
          >
            {formattedPrice}
          </span>

          {isAvailable ? (
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border px-2 text-[11px] font-bold transition-colors duration-150",
                inCartQty > 0
                  ? "border-[#A11D20]/35 bg-red-50/85 text-[#A11D20] group-hover:border-[#A11D20] group-hover:bg-[#A11D20] group-hover:text-white dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 dark:group-hover:border-[#B91C1C] dark:group-hover:bg-[#B91C1C] dark:group-hover:text-white"
                  : "border-slate-200 bg-slate-50 text-slate-700 group-hover:border-[#A11D20] group-hover:bg-[#A11D20] group-hover:text-white dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200 dark:group-hover:border-[#B91C1C] dark:group-hover:bg-[#B91C1C] dark:group-hover:text-white"
              )}
            >
              <Plus size={12} />
              <span>Add</span>
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex h-7 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2 text-[10.5px] font-semibold text-slate-400 opacity-75 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-500"
            >
              <Ban size={11} />
              <span>Add</span>
            </span>
          )}
        </div>
      </div>
    </button>
  );
}
