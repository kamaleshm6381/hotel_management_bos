"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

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
  lastAddedTime?: number;
  onIncrease: (id: number) => void;
  onDecrease: (id: number) => void;
  onRemove: (id: number) => void;
};

export function BillItem({
  item,
  isRecentlyAdded = false,
  lastAddedTime = 0,
  onIncrease,
  onDecrease,
  onRemove,
}: BillItemProps) {
  const [highlight, setHighlight] = useState(false);

  useEffect(() => {
    if (isRecentlyAdded && lastAddedTime > 0) {
      setHighlight(true);
      const timer = setTimeout(() => {
        setHighlight(false);
      }, 750);
      return () => clearTimeout(timer);
    }
  }, [isRecentlyAdded, lastAddedTime, item.quantity]);

  return (
    <div
      id={`bill-item-${item.id}`}
      className={`flex min-h-12 items-center gap-2 rounded-lg border-b border-slate-100 dark:border-zinc-800/80 px-2 py-2 transition-all duration-200 ${
        highlight
          ? "animate-bill-item-highlight border-orange-300 shadow-xs"
          : "hover:bg-orange-50/20 dark:hover:bg-zinc-800/40"
      }`}
    >
      {/* Dish name */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
            {item.name}
          </p>
          {highlight && (
            <span className="inline-flex items-center rounded-full bg-emerald-100 px-1.5 py-0.2 text-[10px] font-bold text-emerald-800 animate-in fade-in zoom-in-75 duration-150">
              +1
            </span>
          )}
        </div>
        <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
          ₹{item.price.toFixed(2)} each
        </p>
      </div>

      {/* Item total */}
      <div className="w-20 shrink-0 text-right">
        <p
          className={`text-sm font-extrabold text-slate-900 dark:text-white transition-colors ${
            highlight ? "text-[#EA580C]" : ""
          }`}
        >
          ₹{(item.price * item.quantity).toFixed(2)}
        </p>
      </div>

      {/* Quantity controls */}
      <div className="flex shrink-0 items-center gap-1">
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Decrease ${item.name} quantity`}
          onClick={() => onDecrease(item.id)}
          disabled={item.quantity <= 1}
          className="size-7 border-slate-200 text-slate-800 hover:bg-slate-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
        >
          <Minus size={13} />
        </Button>

        <span
          className={`w-6 text-center text-sm font-bold tabular-nums transition-transform ${
            highlight ? "animate-qty-pop text-[#EA580C] font-extrabold" : "text-slate-900 dark:text-white"
          }`}
        >
          {item.quantity}
        </span>

        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={`Increase ${item.name} quantity`}
          onClick={() => onIncrease(item.id)}
          className="size-7 border-orange-200 text-[#FF7A00] hover:bg-orange-50 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          <Plus size={13} />
        </Button>
      </div>

      {/* Delete with X */}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Remove ${item.name} from bill`}
        onClick={() => onRemove(item.id)}
        className="size-7 shrink-0 text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
      >
        <X size={17} />
      </Button>
    </div>
  );
}