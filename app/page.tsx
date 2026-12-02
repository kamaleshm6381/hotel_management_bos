"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, ReceiptText, UtensilsCrossed } from "lucide-react";

import { FoodMenu } from "@/components/billing/food-menu";
import { CurrentBill } from "@/components/billing/current-bill";
import type { InlineBillingStage } from "@/components/billing/inline-checkout-panel";
import type { PaymentDetails } from "@/components/billing/checkout-dialog";
import type { CompletedBill } from "@/components/billing/bill-receipt";
import {
  PosShortcutsHelp,
  hasOpenBlockingOverlay,
  isEditableKeyboardTarget,
} from "@/components/billing/pos-shortcuts-help";
import { PageHeader } from "@/components/common/page-header";
import { useBillingStore } from "@/stores/billing.store";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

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
      <div className="flex items-center gap-1.5 rounded-full border border-red-300 bg-[#991B1B] px-3 py-1 text-xs font-bold text-white shadow-xl shadow-red-900/30">
        <span className="rounded-full bg-white/25 px-1.5 text-[10px] font-extrabold">
          +1
        </span>
        <span className="max-w-[110px] truncate">{pill.name}</span>
        <span className="text-[10px] text-red-100 financial-value">
          ₹{pill.price}
        </span>
      </div>
    </div>
  );
}

function getEffectiveZoom(): number {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return 1;
  }

  try {
    const computedZoomStr = getComputedStyle(document.documentElement).zoom;
    if (computedZoomStr) {
      const cz = parseFloat(computedZoomStr);
      if (!isNaN(cz) && cz > 0 && Math.abs(cz - 1) > 0.001) {
        return cz;
      }
    }

    const cssVarStr = getComputedStyle(document.documentElement).getPropertyValue(
      "--zoom-factor"
    );
    if (cssVarStr) {
      const cv = parseFloat(cssVarStr);
      if (!isNaN(cv) && cv > 0 && Math.abs(cv - 1) > 0.001) {
        return cv;
      }
    }

    const inlineZoom = (
      document.documentElement.style as unknown as Record<string, string>
    )?.zoom;
    if (inlineZoom) {
      const iz = parseFloat(inlineZoom);
      if (!isNaN(iz) && iz > 0) {
        return iz > 5 ? iz / 100 : iz;
      }
    }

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

const RECENTLY_ADDED_DURATION_MS = 1800;

export default function HomePage() {
  const [billingStage, setBillingStage] = useState<InlineBillingStage>("bill");
  const [completedBill, setCompletedBill] = useState<CompletedBill | null>(
    null
  );
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [recentlyAddedIds, setRecentlyAddedIds] = useState<
    Record<number, boolean>
  >({});
  const [lastAddedId, setLastAddedId] = useState<number | null>(null);
  const [lastAddedTime, setLastAddedTime] = useState<number>(0);
  const [flyingPills, setFlyingPills] = useState<FlyingPill[]>([]);
  const submittingBillRef = useRef(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const billPanelRef = useRef<HTMLDivElement>(null);
  const recentlyAddedTimersRef = useRef<
    Record<number, ReturnType<typeof setTimeout>>
  >({});

  const items = useBillingStore((state) => state.items);
  const addItem = useBillingStore((state) => state.addItem);
  const increaseQuantity = useBillingStore((state) => state.increaseQuantity);
  const decreaseQuantity = useBillingStore((state) => state.decreaseQuantity);
  const removeItem = useBillingStore((state) => state.removeItem);
  const clearBill = useBillingStore((state) => state.clearBill);
  const addBill = useBillingStore((state) => state.addBill);

  const subtotal = items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  const scrollToBillPanel = useCallback(() => {
    const el = billPanelRef.current;
    if (!el || typeof window === "undefined") return;
    const prefersReducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    el.scrollIntoView({
      behavior: prefersReducedMotion ? "auto" : "smooth",
      block: "start",
    });
  }, []);

  const cartQuantities = useMemo(() => {
    const map: Record<number, number> = {};
    items.forEach((item) => {
      map[item.id] = item.quantity;
    });
    return map;
  }, [items]);

  const removeFlyingPill = useCallback((id: string) => {
    setFlyingPills((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const clearAllRecentlyAdded = useCallback(() => {
    const timers = recentlyAddedTimersRef.current;
    Object.values(timers).forEach((timer) => clearTimeout(timer));
    recentlyAddedTimersRef.current = {};
    setRecentlyAddedIds({});
  }, []);

  const clearRecentlyAddedItem = useCallback((id: number) => {
    const existing = recentlyAddedTimersRef.current[id];
    if (existing) {
      clearTimeout(existing);
      delete recentlyAddedTimersRef.current[id];
    }
    setRecentlyAddedIds((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const triggerRecentlyAdded = useCallback((id: number) => {
    const existing = recentlyAddedTimersRef.current[id];
    if (existing) {
      clearTimeout(existing);
    }

    setRecentlyAddedIds((prev) => ({ ...prev, [id]: true }));
    recentlyAddedTimersRef.current[id] = setTimeout(() => {
      delete recentlyAddedTimersRef.current[id];
      setRecentlyAddedIds((prev) => {
        if (!prev[id]) return prev;
        const next = { ...prev };
        delete next[id];
        return next;
      });
    }, RECENTLY_ADDED_DURATION_MS);
  }, []);

  // Always start with a clear bill whenever entering the Billing Counter
  useEffect(() => {
    submittingBillRef.current = false;
    clearBill();
    queueMicrotask(() => {
      clearAllRecentlyAdded();
      setBillingStage("bill");
      setCompletedBill(null);
      setShortcutsOpen(false);
      setLastAddedId(null);
      setLastAddedTime(0);
      setFlyingPills([]);
    });

    return () => {
      submittingBillRef.current = false;
      Object.values(recentlyAddedTimersRef.current).forEach((timer) =>
        clearTimeout(timer)
      );
      recentlyAddedTimersRef.current = {};
      clearBill();
    };
  }, [clearBill, clearAllRecentlyAdded]);

  function handleAddItem(
    item: { id: number; name: string; price: number; category: string },
    event?: React.MouseEvent<HTMLButtonElement>
  ) {
    // Tapping a dish after completion cleanly begins a new bill
    if (billingStage === "receipt") {
      submittingBillRef.current = false;
      setCompletedBill(null);
      setBillingStage("bill");
    } else if (billingStage === "confirm") {
      setBillingStage("payment");
    }

    addItem(item);
    setLastAddedId(item.id);
    const now = Date.now();
    setLastAddedTime(now);
    triggerRecentlyAdded(item.id);

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (
      !prefersReducedMotion &&
      event?.currentTarget &&
      typeof window !== "undefined"
    ) {
      const sourceRect = event.currentTarget.getBoundingClientRect();
      const zoom = getEffectiveZoom();
      const startX = (sourceRect.left + sourceRect.width / 2) / zoom;
      const startY = (sourceRect.top + sourceRect.height / 2) / zoom;

      setTimeout(() => {
        const itemRow = document.getElementById(`bill-item-${item.id}`);
        const scrollContainer = document.getElementById(
          "current-bill-scroll-container"
        );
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

  const handleIncreaseItem = useCallback(
    (id: number) => {
      increaseQuantity(id);
      setLastAddedId(id);
      setLastAddedTime(Date.now());
      triggerRecentlyAdded(id);
    },
    [increaseQuantity, triggerRecentlyAdded]
  );

  const handleRemoveItem = useCallback(
    (id: number) => {
      removeItem(id);
      clearRecentlyAddedItem(id);
    },
    [removeItem, clearRecentlyAddedItem]
  );

  const handleClearBill = useCallback(() => {
    clearBill();
    clearAllRecentlyAdded();
  }, [clearBill, clearAllRecentlyAdded]);

  const handleCheckout = useCallback(() => {
    if (items.length === 0) return;
    submittingBillRef.current = false;
    setBillingStage("payment");
  }, [items.length]);

  function handleConfirmPayment(payment: PaymentDetails) {
    if (items.length === 0 || submittingBillRef.current) return;
    submittingBillRef.current = true;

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
      subtotal: billTotal,
      tax: 0,
      taxRate: 0,
      total: billTotal,
      paymentMethod: payment,
    };

    addBill(bill);
    setCompletedBill(bill);
    clearAllRecentlyAdded();
    clearBill();
    setBillingStage("receipt");
  }

  function handleNewBill() {
    submittingBillRef.current = false;
    clearAllRecentlyAdded();
    clearBill();
    setCompletedBill(null);
    setBillingStage("bill");
  }

  const activeStage: InlineBillingStage =
    billingStage === "receipt" && completedBill
      ? "receipt"
      : items.length === 0
      ? "bill"
      : billingStage;

  // Counter-friendly global shortcuts (/ dish search, ? shortcuts help, Ctrl/Cmd+Enter proceed checkout)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || hasOpenBlockingOverlay()) return;

      if (
        event.key === "?" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        if (isEditableKeyboardTarget(event.target)) return;
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }

      if (shortcutsOpen) return;

      if (
        event.key === "/" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey
      ) {
        if (isEditableKeyboardTarget(event.target)) return;
        event.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
        return;
      }

      if (
        event.key === "Enter" &&
        (event.ctrlKey || event.metaKey) &&
        !event.altKey
      ) {
        if (isEditableKeyboardTarget(event.target)) return;
        if (activeStage === "bill" && items.length > 0) {
          event.preventDefault();
          handleCheckout();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [activeStage, items.length, shortcutsOpen, handleCheckout]);

  const showMobileDockBar = activeStage === "bill" && items.length > 0;

  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-3.5 lg:h-full lg:overflow-hidden",
        showMobileDockBar && "pb-20 lg:pb-0"
      )}
    >
      <PageHeader
        title="Billing Counter"
        description="Select dishes from the menu, manage order quantities, and complete checkout inline."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>POS Ready</span>
          </span>
        }
        actions={
          <PosShortcutsHelp
            open={shortcutsOpen}
            onOpenChange={setShortcutsOpen}
          />
        }
        className="shrink-0 pb-3"
      />

      {/* Two-Column POS Workspace (~59-61% Food Selection / ~39-41% Current Bill on Desktop) */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 xl:gap-4 lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden lg:grid-cols-[minmax(0,1.45fr)_minmax(300px,1fr)] xl:grid-cols-[minmax(0,1.5fr)_minmax(350px,1fr)] 2xl:grid-cols-[minmax(0,1.55fr)_minmax(380px,1fr)]">
        {/* Left Panel: Food Menu Selection (Independent Scroll Grid) */}
        <Card className="flex min-h-0 flex-col gap-0 overflow-hidden py-0 shadow-xs lg:h-full">
          <CardHeader className="shrink-0 flex flex-row items-center justify-between border-b border-slate-200/80 px-4 py-3 sm:px-5 dark:border-[#343A40]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                <UtensilsCrossed size={16} />
              </span>
              <div className="min-w-0">
                <CardTitle className="text-sm font-bold text-slate-900 dark:text-white">
                  Food Menu
                </CardTitle>
                <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  Search or filter dishes by category to add directly to the bill
                </p>
              </div>
            </div>
          </CardHeader>

          <CardContent className="flex min-h-0 flex-1 flex-col overflow-hidden p-3.5 sm:p-4 lg:p-4">
            <FoodMenu
              cartQuantities={cartQuantities}
              searchInputRef={searchInputRef}
              onAddToBill={handleAddItem}
            />
          </CardContent>
        </Card>

        {/* Right Panel: Fixed Current Bill -> Payment -> Confirmation -> Receipt */}
        <div
          ref={billPanelRef}
          id="pos-current-bill"
          className="flex min-h-[380px] flex-col lg:h-full lg:min-h-0 lg:overflow-hidden"
        >
          <CurrentBill
            items={items}
            stage={activeStage}
            completedBill={completedBill}
            recentlyAddedIds={recentlyAddedIds}
            lastAddedId={lastAddedId}
            lastAddedTime={lastAddedTime}
            onIncrease={handleIncreaseItem}
            onDecrease={decreaseQuantity}
            onRemove={handleRemoveItem}
            onClear={handleClearBill}
            onCheckout={handleCheckout}
            onStageChange={setBillingStage}
            onCompletePayment={handleConfirmPayment}
            onNewBill={handleNewBill}
          />
        </div>
      </div>

      {/* Mobile & Tablet Quick Cart Bar (keeps Grand Total & Checkout accessible while browsing) */}
      {showMobileDockBar && (
        <div
          role="region"
          aria-label="Current bill quick summary"
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/95 bg-white/95 px-4 py-2.5 shadow-[0_-6px_20px_-6px_rgba(15,23,42,0.12)] backdrop-blur-sm lg:hidden dark:border-[#343A40] dark:bg-[#1E2226]/95 dark:shadow-[0_-6px_20px_-6px_rgba(0,0,0,0.45)]"
        >
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-slate-500 financial-value dark:text-slate-400">
                {totalQuantity} {totalQuantity === 1 ? "item" : "items"} in bill
              </p>
              <p className="truncate text-base font-extrabold text-[#A11D20] financial-value dark:text-red-400">
                ₹{subtotal.toFixed(2)}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={scrollToBillPanel}
                className="h-9 gap-1.5 text-xs font-semibold"
              >
                <ReceiptText size={14} className="text-[#A11D20] dark:text-red-400" />
                <span>View Bill</span>
              </Button>

              <Button
                type="button"
                size="sm"
                onClick={() => {
                  handleCheckout();
                  scrollToBillPanel();
                }}
                className="h-9 gap-1.5 bg-[#A11D20] px-3.5 text-xs font-bold text-white shadow-xs hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
              >
                <span>Checkout</span>
                <ArrowRight size={14} />
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Floating Motion Pills */}
      {flyingPills.map((pill) => (
        <FlyingPillItem
          key={pill.id}
          pill={pill}
          onComplete={removeFlyingPill}
        />
      ))}
    </div>
  );
}
