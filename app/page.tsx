"use client";

import { useCallback, useEffect, useState } from "react";

import { FoodMenu } from "@/components/billing/food-menu";
import { CurrentBill } from "@/components/billing/current-bill";

import {
  CheckoutDialog,
  type PaymentDetails,
} from "@/components/billing/checkout-dialog";

import {
  BillReceipt,
  type CompletedBill,
} from "@/components/billing/bill-receipt";

import { useBillingStore } from "@/stores/billing.store";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type FlyingPill = {
  id: string;
  name: string;
  price: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
};

function FlyingPillItem({
  pill,
  onComplete,
}: {
  pill: FlyingPill;
  onComplete: (id: string) => void;
}) {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setActive(true);
    });
    const timer = setTimeout(() => {
      onComplete(pill.id);
    }, 550);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [pill.id, onComplete]);

  const x = active ? pill.targetX : pill.startX;
  const y = active ? pill.targetY : pill.startY;
  const scale = active ? 0.45 : 1;
  const opacity = active ? 0.2 : 1;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed z-50 transition-all ease-[cubic-bezier(0.16,1,0.3,1)]"
      style={{
        left: 0,
        top: 0,
        transform: `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) scale(${scale})`,
        opacity,
        transitionDuration: "500ms",
      }}
    >
      <div className="flex items-center gap-1.5 rounded-full border border-orange-300 bg-[#FF7A00] px-3 py-1 text-xs font-bold text-white shadow-xl shadow-orange-500/40">
        <span className="rounded-full bg-white/30 px-1 text-[10px] font-extrabold">+1</span>
        <span className="max-w-[110px] truncate">{pill.name}</span>
        <span className="text-orange-100 text-[10px]">₹{pill.price}</span>
      </div>
    </div>
  );
}

function getEffectiveZoom(): number {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return 1;
  }

  try {
    // 1. Check computed style zoom on documentElement (standard in Chromium)
    const computedZoomStr = getComputedStyle(document.documentElement).zoom;
    if (computedZoomStr) {
      const cz = parseFloat(computedZoomStr);
      if (!isNaN(cz) && cz > 0 && Math.abs(cz - 1) > 0.001) {
        return cz;
      }
    }

    // 2. Check CSS custom property --zoom-factor
    const cssVarStr = getComputedStyle(document.documentElement).getPropertyValue("--zoom-factor");
    if (cssVarStr) {
      const cv = parseFloat(cssVarStr);
      if (!isNaN(cv) && cv > 0 && Math.abs(cv - 1) > 0.001) {
        return cv;
      }
    }

    // 3. Check inline style.zoom on documentElement
    const inlineZoom = (document.documentElement.style as unknown as Record<string, string>)?.zoom;
    if (inlineZoom) {
      const iz = parseFloat(inlineZoom);
      if (!isNaN(iz) && iz > 0) {
        return iz > 5 ? iz / 100 : iz;
      }
    }

    // 4. Check stored zoom from DisplayControls / DisplaySettings
    const stored = localStorage.getItem("hotel_billing_zoom");
    if (stored) {
      const parsed = parseFloat(stored);
      if (!isNaN(parsed) && parsed > 0 && Math.abs(parsed - 100) > 0.5) {
        return parsed / 100;
      }
    }
  } catch {
    // fallback safely
  }

  return 1;
}

export default function HomePage() {
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [receiptOpen, setReceiptOpen] = useState(false);

  const [completedBill, setCompletedBill] =
    useState<CompletedBill | null>(null);

  const [lastAddedId, setLastAddedId] = useState<number | null>(null);
  const [lastAddedTime, setLastAddedTime] = useState<number>(0);
  const [flyingPills, setFlyingPills] = useState<FlyingPill[]>([]);

  const items = useBillingStore((state) => state.items);
  const addItem = useBillingStore((state) => state.addItem);

  const increaseQuantity = useBillingStore(
    (state) => state.increaseQuantity
  );

  const decreaseQuantity = useBillingStore(
    (state) => state.decreaseQuantity
  );

  const removeItem = useBillingStore(
    (state) => state.removeItem
  );

  const clearBill = useBillingStore(
    (state) => state.clearBill
  );

  const addBill = useBillingStore(
    (state) => state.addBill
  );

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const removeFlyingPill = useCallback((id: string) => {
    setFlyingPills((prev) => prev.filter((p) => p.id !== id));
  }, []);

  // Always start with a completely clear, fresh bill whenever entering the Billing Counter
  useEffect(() => {
    clearBill();
    setLastAddedId(null);
    setLastAddedTime(0);
    setFlyingPills([]);

    return () => {
      clearBill();
    };
  }, [clearBill]);

  function handleAddItem(
    item: { id: number; name: string; price: number; category: string },
    event?: React.MouseEvent<HTMLButtonElement>
  ) {
    addItem(item);
    setLastAddedId(item.id);
    const now = Date.now();
    setLastAddedTime(now);

    if (event?.currentTarget && typeof window !== "undefined") {
      const sourceRect = event.currentTarget.getBoundingClientRect();
      const zoom = getEffectiveZoom();
      const startX = (sourceRect.left + sourceRect.width / 2) / zoom;
      const startY = (sourceRect.top + sourceRect.height / 2) / zoom;

      // Small delay allows React to mount/update the DOM row so both the 1st item
      // and every subsequent item fly to their exact matching row in the bill list
      setTimeout(() => {
        const itemRow = document.getElementById(`bill-item-${item.id}`);
        const scrollContainer = document.getElementById("current-bill-scroll-container");
        const itemsList = document.getElementById("current-bill-items-list");

        let targetX = (window.innerWidth - 180) / zoom;
        let targetY = 220 / zoom;

        if (itemRow) {
          if (scrollContainer) {
            const rowRect = itemRow.getBoundingClientRect();
            const contRect = scrollContainer.getBoundingClientRect();
            if (rowRect.top < contRect.top || rowRect.bottom > contRect.bottom) {
              itemRow.scrollIntoView({ block: "nearest", behavior: "smooth" });
            }
          }
          const rowRect = itemRow.getBoundingClientRect();
          targetX = (rowRect.left + rowRect.width / 2) / zoom;
          targetY = (rowRect.top + rowRect.height / 2) / zoom;
        } else if (itemsList && itemsList.lastElementChild) {
          const lastRect = itemsList.lastElementChild.getBoundingClientRect();
          targetX = (lastRect.left + lastRect.width / 2) / zoom;
          targetY = (lastRect.top + lastRect.height / 2) / zoom;
        } else if (scrollContainer) {
          const contRect = scrollContainer.getBoundingClientRect();
          targetX = (contRect.left + contRect.width / 2) / zoom;
          targetY = (contRect.top + 28) / zoom;
        }

        const pillId = `${item.id}-${now}-${Math.random()}`;
        setFlyingPills((prev) => [
          ...prev.slice(-4),
          {
            id: pillId,
            name: item.name,
            price: item.price,
            startX,
            startY,
            targetX,
            targetY,
          },
        ]);
      }, 20);
    }
  }

  function handleCheckout() {
    if (items.length === 0) return;

    setCheckoutOpen(true);
  }

  function handleConfirmPayment(payment: PaymentDetails) {
    if (items.length === 0) return;

    const currentItems = [...items];
    const billTotal = subtotal;

    const bill: CompletedBill = {
      billNumber: `BILL-${Date.now()}`,
      date: new Date().toLocaleString("en-IN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
      items: currentItems.map((item) => ({
        id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      })),
      total: billTotal,
      paymentMethod: payment,
    };

    addBill(bill);
    setCompletedBill(bill);
    clearBill();
    setCheckoutOpen(false);

    // Small delay ensures Radix modal backdrop cleanup finishes cleanly before receipt opens
    setTimeout(() => {
      setReceiptOpen(true);
    }, 120);
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(340px,1fr)]">
      {/* Food Menu */}
      <Card className="flex min-h-[500px] flex-col border-slate-200/80 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <CardHeader className="shrink-0 px-4 py-3 border-b border-slate-100 dark:border-zinc-800">
          <CardTitle className="text-base font-bold text-slate-900 dark:text-white">
            Food Menu
          </CardTitle>
        </CardHeader>

        <CardContent className="min-h-0 flex-1">
          <FoodMenu onAddToBill={handleAddItem} />
        </CardContent>
      </Card>

      {/* Current Bill */}
      <div className="flex h-full min-h-[500px] flex-col">
        <CurrentBill
          items={items}
          lastAddedId={lastAddedId}
          lastAddedTime={lastAddedTime}
          onIncrease={increaseQuantity}
          onDecrease={decreaseQuantity}
          onRemove={removeItem}
          onClear={clearBill}
          onCheckout={handleCheckout}
        />
      </div>

      {/* Floating Motion Pills */}
      {flyingPills.map((pill) => (
        <FlyingPillItem
          key={pill.id}
          pill={pill}
          onComplete={removeFlyingPill}
        />
      ))}

      {/* Checkout */}
      <CheckoutDialog
        open={checkoutOpen}
        onOpenChange={setCheckoutOpen}
        total={subtotal}
        onConfirmPayment={handleConfirmPayment}
      />

      {/* Receipt */}
      {completedBill !== null && (
        <BillReceipt
          open={receiptOpen}
          onOpenChange={setReceiptOpen}
          bill={completedBill}
        />
      )}
    </div>
  );
}
