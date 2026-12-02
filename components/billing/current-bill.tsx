"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, ReceiptText, ShoppingBasket, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  BillItem,
  type BillLineItem,
} from "@/components/billing/bill-item";
import { BillSummary } from "@/components/billing/bill-summary";
import {
  InlineCheckoutPanel,
  InlineReceiptPanel,
  type InlineBillingStage,
} from "@/components/billing/inline-checkout-panel";
import type { PaymentDetails } from "@/components/billing/checkout-dialog";
import type { CompletedBill } from "@/components/billing/bill-receipt";
import {
  ShortcutHint,
  useModifierKeyLabel,
} from "@/components/billing/pos-shortcuts-help";
import { cn } from "@/lib/utils";

type CurrentBillProps = {
  items: BillLineItem[];
  stage?: InlineBillingStage;
  completedBill?: CompletedBill | null;
  recentlyAddedIds?: Record<number, boolean>;
  lastAddedId?: number | null;
  lastAddedTime?: number;
  onIncrease: (id: number) => void;
  onDecrease: (id: number) => void;
  onRemove: (id: number) => void;
  onClear: () => void;
  onCheckout: () => void;
  onStageChange?: (stage: "bill" | "payment" | "confirm") => void;
  onCompletePayment?: (payment: PaymentDetails) => void;
  onNewBill?: () => void;
};

export function CurrentBill({
  items,
  stage = "bill",
  completedBill = null,
  recentlyAddedIds,
  lastAddedId = null,
  lastAddedTime = 0,
  onIncrease,
  onDecrease,
  onRemove,
  onClear,
  onCheckout,
  onStageChange,
  onCompletePayment,
  onNewBill,
}: CurrentBillProps) {
  const [isBumping, setIsBumping] = useState(false);
  const modKey = useModifierKeyLabel();

  useEffect(() => {
    if (lastAddedTime > 0) {
      queueMicrotask(() => setIsBumping(true));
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

  const totalQuantity = items.reduce((total, item) => total + item.quantity, 0);

  return (
    <Card className="flex h-full min-h-0 flex-1 flex-col gap-0 overflow-hidden border-slate-200/95 bg-white py-0 shadow-sm ring-1 ring-slate-900/[0.03] dark:border-[#3F4750] dark:bg-[#1E2226] dark:ring-white/[0.04]">
      {stage === "receipt" && completedBill && onNewBill ? (
        <InlineReceiptPanel bill={completedBill} onNewBill={onNewBill} />
      ) : (stage === "payment" || stage === "confirm") &&
        items.length > 0 &&
        onStageChange &&
        onCompletePayment ? (
        <InlineCheckoutPanel
          stage={stage}
          items={items}
          subtotal={subtotal}
          onStageChange={onStageChange}
          onCompletePayment={onCompletePayment}
        />
      ) : (
        <div
          key="stage-bill"
          className="animate-panel-enter flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <CardHeader className="shrink-0 border-b border-slate-200/80 bg-slate-50/75 px-4 py-3 dark:border-[#343A40] dark:bg-[#191C20]/85">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div
                  id="current-bill-target"
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-lg border border-red-200/80 bg-red-50 text-[#991B1B] transition-all duration-200 motion-reduce:transition-none dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400",
                    isBumping && "ring-2 ring-[#A11D20]/25 shadow-xs"
                  )}
                >
                  <ReceiptText size={16} />
                </div>

                <div>
                  <div className="flex items-center gap-2">
                    <CardTitle className="text-sm font-bold text-slate-900 dark:text-white">
                      Current Bill
                    </CardTitle>
                    {isBumping && (
                      <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-[#A11D20] animate-in fade-in duration-150 motion-reduce:animate-none dark:border-red-900/50 dark:bg-red-950/50 dark:text-red-300">
                        Updated
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 financial-value dark:text-slate-400">
                    {totalQuantity} {totalQuantity === 1 ? "item" : "items"} ·{" "}
                    {items.length} {items.length === 1 ? "dish" : "dishes"}
                  </p>
                </div>
              </div>

              {items.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={onClear}
                  className="h-8 gap-1 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                >
                  <Trash2 size={13} />
                  <span>Clear</span>
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent className="flex min-h-0 flex-1 flex-col gap-3 overflow-hidden p-3.5 sm:p-4">
            {/* Independently Scrollable Bill Line Items */}
            <div
              id="current-bill-scroll-container"
              className="erp-scroll max-h-[38dvh] min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pr-1 lg:max-h-none"
            >
              {items.length > 0 ? (
                <div
                  id="current-bill-items-list"
                  className="divide-y divide-slate-100 dark:divide-[#343A40]"
                >
                  {items.map((item) => (
                    <BillItem
                      key={item.id}
                      item={item}
                      isRecentlyAdded={Boolean(
                        recentlyAddedIds
                          ? recentlyAddedIds[item.id]
                          : item.id === lastAddedId
                      )}
                      onIncrease={onIncrease}
                      onDecrease={onDecrease}
                      onRemove={onRemove}
                    />
                  ))}
                </div>
              ) : (
                <div
                  id="current-bill-empty-state"
                  className="flex h-full min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-6 text-center dark:border-[#343A40] dark:bg-[#191C20]"
                >
                  <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-xl border border-red-200/70 bg-red-50 text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                    <ShoppingBasket size={20} />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    Your bill is empty
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Select dishes from the menu panel to start billing.
                  </p>
                </div>
              )}
            </div>

            {/* Summary & Prominent Checkout Button */}
            <div className="shrink-0 space-y-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 dark:border-[#343A40] dark:bg-[#191C20]">
              <BillSummary subtotal={subtotal} />

              <Button
                type="button"
                disabled={items.length === 0}
                onClick={onCheckout}
                className="h-11 w-full gap-2 bg-[#991B1B] text-sm font-bold text-white shadow-sm hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
              >
                <span>Proceed to Checkout · ₹{subtotal.toFixed(2)}</span>
                <ArrowRight size={16} />
                {items.length > 0 && (
                  <ShortcutHint
                    keys={[modKey, "↵"]}
                    variant="primary"
                    className="ml-0.5 hidden sm:inline-flex"
                  />
                )}
              </Button>
            </div>
          </CardContent>
        </div>
      )}
    </Card>
  );
}
