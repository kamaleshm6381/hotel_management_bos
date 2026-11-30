"use client";

import { useEffect, useMemo, useState } from "react";
import { ReceiptText, ShoppingBasket, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";

import {
  BillItem,
  type BillLineItem,
} from "@/components/billing/bill-item";
import { BillSummary } from "@/components/billing/bill-summary";

type CurrentBillProps = {
  items: BillLineItem[];
  lastAddedId?: number | null;
  lastAddedTime?: number;
  onIncrease: (id: number) => void;
  onDecrease: (id: number) => void;
  onRemove: (id: number) => void;
  onClear: () => void;
  onCheckout: () => void;
};

export function CurrentBill({
  items,
  lastAddedId = null,
  lastAddedTime = 0,
  onIncrease,
  onDecrease,
  onRemove,
  onClear,
  onCheckout,
}: CurrentBillProps) {
  const [isBumping, setIsBumping] = useState(false);

  useEffect(() => {
    if (lastAddedTime > 0) {
      setIsBumping(true);
      const timer = setTimeout(() => {
        setIsBumping(false);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [lastAddedTime]);

  const subtotal = useMemo(
    () => items.reduce((total, item) => total + item.price * item.quantity, 0),
    [items]
  );

  const totalQuantity = items.reduce(
    (total, item) => total + item.quantity,
    0
  );

  return (
    <Card className="flex h-full min-h-[350px] flex-col border-slate-200/80 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <CardHeader className="shrink-0 px-3 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <div
              id="current-bill-target"
              className={`rounded-md bg-orange-50 p-1.5 text-[#FF7A00] dark:bg-orange-950/40 dark:text-orange-400 transition-all duration-200 ${
                isBumping
                  ? "animate-cart-bump ring-2 ring-[#FF7A00]/50 shadow-sm"
                  : ""
              }`}
            >
              <ReceiptText size={17} />
            </div>

            <div>
              <div className="flex items-center gap-1.5">
                <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
                  Current Bill
                </CardTitle>
                {isBumping && (
                  <span className="inline-flex items-center rounded-full bg-orange-100 px-1.5 py-0.2 text-[10px] font-bold text-[#FF7A00] animate-in fade-in zoom-in-75 duration-150">
                    Updated
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                {totalQuantity} items · {items.length} different dishes
              </p>
            </div>
          </div>

          {items.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClear}
              className="h-8 px-2 text-xs text-red-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
            >
              <Trash2 size={14} />
              Clear
            </Button>
          )}
        </div>
      </CardHeader>

      <Separator className="bg-slate-200/80 dark:bg-zinc-800" />

      <CardContent className="flex min-h-0 flex-1 flex-col gap-2 p-3">
        <div
          id="current-bill-scroll-container"
          className="min-h-0 flex-1 overflow-y-auto"
        >
          {items.length > 0 ? (
            <div id="current-bill-items-list" className="space-y-1">
              {items.map((item) => (
                <BillItem
                  key={item.id}
                  item={item}
                  isRecentlyAdded={item.id === lastAddedId}
                  lastAddedTime={lastAddedTime}
                  onIncrease={onIncrease}
                  onDecrease={onDecrease}
                  onRemove={onRemove}
                />
              ))}
            </div>
          ) : (
            <div
              id="current-bill-empty-state"
              className="flex h-full min-h-32 flex-col items-center justify-center text-center"
            >
              <ShoppingBasket size={24} className="mb-2 text-[#FF7A00]" />
              <p className="text-sm font-semibold text-slate-700 dark:text-zinc-300">
                Your bill is empty
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-400">
                Add food items from the menu.
              </p>
            </div>
          )}
        </div>

        <div className="shrink-0 space-y-2 border-t border-slate-200/80 dark:border-zinc-800 pt-2">
          <BillSummary subtotal={subtotal} />

          <Button
            type="button"
            disabled={items.length === 0}
            onClick={onCheckout}
            className="h-9 w-full bg-gradient-to-r from-[#FF7A00] to-[#EA580C] text-sm font-bold text-white hover:opacity-95 disabled:cursor-not-allowed shadow-sm"
          >
            Proceed to Checkout · ₹{subtotal.toFixed(2)}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}