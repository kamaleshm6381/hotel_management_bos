"use client";

import { Check, Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type BillLineItem = {
  id: number;
  name: string;
  price: number;
  quantity: number;
  category: string;
};

type BillItemProps = {
  item: BillLineItem;
  isRecentlyAdded?: boolean;
  onIncrease: (id: number) => void;
  onDecrease: (id: number) => void;
  onRemove: (id: number) => void;
};

export function BillItem({
  item,
  isRecentlyAdded = false,
  onIncrease,
  onDecrease,
  onRemove,
}: BillItemProps) {
  return (
    <div
      id={`bill-item-${item.id}`}
      className={cn(
        "flex min-h-12 items-center gap-1.5 rounded-lg px-2 py-2 transition-colors duration-200 motion-reduce:transition-none xl:gap-2",
        isRecentlyAdded
          ? "bg-emerald-50/75 dark:bg-emerald-950/25"
          : "hover:bg-slate-50/90 dark:hover:bg-[#252A30]/60"
      )}
    >
      {/* Dish Name, Temporary "Added" Badge & Unit Price */}
      <div className="min-w-0 flex-1">
        <div className="flex h-5 items-center gap-1.5">
          <p
            className="min-w-0 truncate text-[13px] font-semibold leading-5 text-slate-900 dark:text-white"
            title={item.name}
          >
            {item.name}
          </p>
          {isRecentlyAdded && (
            <span className="inline-flex h-[18px] shrink-0 items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-1.5 text-[10px] font-semibold leading-none text-emerald-700 animate-in fade-in duration-150 motion-reduce:animate-none dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
              <Check className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              <span>Added</span>
            </span>
          )}
        </div>
        <p className="text-[11px] leading-4 text-slate-500 dark:text-slate-400 financial-value">
          ₹{item.price.toFixed(2)} each
        </p>
      </div>

      {/* Quantity Controls */}
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Decrease ${item.name} quantity`}
          onClick={() => onDecrease(item.id)}
          disabled={item.quantity <= 1}
          className="size-6.5 rounded-md"
        >
          <Minus size={12} />
        </Button>

        <span
          className={cn(
            "w-6 text-center text-[13px] font-bold financial-value transition-colors duration-200 motion-reduce:transition-none",
            isRecentlyAdded
              ? "text-[#A11D20] dark:text-red-400"
              : "text-slate-900 dark:text-white"
          )}
        >
          {item.quantity}
        </span>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Increase ${item.name} quantity`}
          onClick={() => onIncrease(item.id)}
          className="size-6.5 rounded-md border-red-200 text-[#991B1B] hover:border-[#991B1B] hover:bg-red-50 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-950/40"
        >
          <Plus size={12} />
        </Button>
      </div>

      {/* Line Total */}
      <div className="min-w-[54px] shrink-0 text-right xl:min-w-[66px]">
        <p
          className={cn(
            "text-[13px] font-bold financial-value transition-colors duration-200 motion-reduce:transition-none",
            isRecentlyAdded
              ? "text-[#A11D20] dark:text-red-400"
              : "text-slate-900 dark:text-white"
          )}
        >
          ₹{(item.price * item.quantity).toFixed(2)}
        </p>
      </div>

      {/* Remove Action */}
      <button
        type="button"
        aria-label={`Remove ${item.name} from bill`}
        title={`Remove ${item.name}`}
        onClick={() => onRemove(item.id)}
        className="flex size-6.5 shrink-0 cursor-pointer items-center justify-center rounded-md border border-transparent text-slate-400 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:hover:border-red-900/50 dark:hover:bg-red-950/40 dark:hover:text-red-400"
      >
        <X size={14} />
      </button>
    </div>
  );
}
