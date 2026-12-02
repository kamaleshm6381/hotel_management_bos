"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  HandCoins,
  Layers,
  Plus,
  Printer,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import type { BillLineItem } from "@/components/billing/bill-item";
import type {
  PaymentDetails,
  PaymentMethod,
} from "@/components/billing/checkout-dialog";
import {
  ReceiptDocument,
  ReceiptPrintPortal,
  triggerReceiptPrint,
  useReceiptPaperFormat,
  type CompletedBill,
} from "@/components/billing/bill-receipt";
import {
  ShortcutHint,
  hasOpenBlockingOverlay,
  isEditableKeyboardTarget,
  useModifierKeyLabel,
} from "@/components/billing/pos-shortcuts-help";
import { checkoutPaymentSchema } from "@/lib/validations/checkout.schema";
import { cn } from "@/lib/utils";

export type InlineBillingStage = "bill" | "payment" | "confirm" | "receipt";

type InlineCheckoutPanelProps = {
  stage: "payment" | "confirm";
  items: BillLineItem[];
  subtotal: number;
  taxRate?: number;
  onStageChange: (stage: "bill" | "payment" | "confirm") => void;
  onCompletePayment: (payment: PaymentDetails) => void;
};

type InlineReceiptPanelProps = {
  bill: CompletedBill;
  onNewBill: () => void;
};

function formatCurrencyLabel(amount: number): string {
  return Number.isInteger(amount) ? amount.toFixed(0) : amount.toFixed(2);
}

function getDynamicQuickAmounts(totalBill: number): number[] {
  if (totalBill <= 0) return [];

  const maxCap =
    totalBill <= 50
      ? 100
      : totalBill <= 200
      ? 500
      : totalBill <= 500
      ? 1000
      : 2000;

  const candidates = new Set<number>([totalBill]);
  const notes = [50, 100, 200, 500, 1000, 2000];

  for (const note of notes) {
    if (note > totalBill && note <= maxCap) {
      candidates.add(note);
    }
  }

  if (totalBill > 100) {
    const next100 = Math.ceil(totalBill / 100) * 100;
    if (next100 > totalBill && next100 <= maxCap) candidates.add(next100);
  }
  if (totalBill > 500) {
    const next500 = Math.ceil(totalBill / 500) * 500;
    if (next500 > totalBill && next500 <= maxCap) candidates.add(next500);
  }

  return Array.from(candidates)
    .sort((a, b) => a - b)
    .slice(0, 4);
}

/**
 * Inline Payment & Payment Confirmation flow embedded directly inside the Current Bill panel.
 */
export function InlineCheckoutPanel({
  stage,
  items,
  subtotal,
  taxRate = 0,
  onStageChange,
  onCompletePayment,
}: InlineCheckoutPanelProps) {
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>("cash");
  const [cashAmountInput, setCashAmountInput] = useState("");
  const [upiAmountInput, setUpiAmountInput] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const modKey = useModifierKeyLabel();
  const cashInputRef = useRef<HTMLInputElement>(null);
  const splitCashInputRef = useRef<HTMLInputElement>(null);
  const submittedRef = useRef(false);

  const taxAmount = (subtotal * taxRate) / 100;
  const totalBill = useMemo(
    () => Math.max(0, Math.round((subtotal + taxAmount) * 100) / 100),
    [subtotal, taxAmount]
  );

  const totalQuantity = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );

  useEffect(() => {
    if (stage === "payment") {
      submittedRef.current = false;
      queueMicrotask(() => setIsSubmitting(false));
      if (paymentMode === "cash") {
        const timer = setTimeout(() => cashInputRef.current?.focus(), 60);
        return () => clearTimeout(timer);
      }
      if (paymentMode === "split") {
        const timer = setTimeout(() => splitCashInputRef.current?.focus(), 60);
        return () => clearTimeout(timer);
      }
    }
  }, [stage, paymentMode]);

  const cashReceived = Math.max(0, Number(cashAmountInput) || 0);
  const upiAmount = Math.max(0, Number(upiAmountInput) || 0);

  const changeDue = Math.max(
    0,
    Math.round((cashReceived - totalBill) * 100) / 100
  );
  const cashRemaining = Math.max(
    0,
    Math.round((totalBill - cashReceived) * 100) / 100
  );
  const isCashExact =
    cashReceived > 0 && Math.abs(cashReceived - totalBill) < 0.001;
  const hasCashChange = cashReceived > totalBill;
  const isCashUnderpaid = cashReceived > 0 && cashReceived < totalBill;
  const isCashEmpty = cashAmountInput.trim() === "" || cashReceived <= 0;

  const splitTotalPaid = Math.round((cashReceived + upiAmount) * 100) / 100;
  const splitDiff = Math.round((totalBill - splitTotalPaid) * 100) / 100;
  const splitRemaining = Math.max(0, splitDiff);
  const splitExcess = splitDiff < -0.01 ? Math.abs(splitDiff) : 0;
  const isSplitMatched =
    cashReceived > 0 && upiAmount > 0 && Math.abs(splitDiff) <= 0.01;

  const isPaymentValid = useMemo(() => {
    if (items.length === 0) return false;
    if (totalBill <= 0) return true;
    if (paymentMode === "upi") return true;
    if (paymentMode === "cash") {
      return cashReceived > 0 && cashRemaining === 0;
    }
    if (paymentMode === "split") {
      return isSplitMatched;
    }
    return false;
  }, [
    items.length,
    totalBill,
    paymentMode,
    cashReceived,
    cashRemaining,
    isSplitMatched,
  ]);

  const quickTenderOptions = useMemo(
    () => getDynamicQuickAmounts(totalBill),
    [totalBill]
  );

  const handleModeChange = useCallback((mode: PaymentMethod) => {
    setPaymentMode(mode);
    setCashAmountInput("");
    setUpiAmountInput("");
    setValidationError("");
  }, []);

  const handleProceedToConfirmation = useCallback(() => {
    if (isSubmitting || submittedRef.current) return;

    const validation = checkoutPaymentSchema.safeParse({
      method: paymentMode,
      totalBill,
      cashReceived,
      upiAmount,
    });

    if (!validation.success) {
      const msg =
        validation.error.issues[0]?.message || "Invalid payment details.";
      setValidationError(msg);
      toast.error(msg);
      return;
    }

    setValidationError("");
    onStageChange("confirm");
  }, [
    isSubmitting,
    paymentMode,
    totalBill,
    cashReceived,
    upiAmount,
    onStageChange,
  ]);

  const handleConfirmAndComplete = useCallback(() => {
    if (isSubmitting || submittedRef.current || !isPaymentValid) return;

    submittedRef.current = true;
    setIsSubmitting(true);

    try {
      let paymentDetails: PaymentDetails;

      if (paymentMode === "cash") {
        paymentDetails = {
          method: "cash",
          cashAmount: totalBill,
          cashReceived,
          changeReturned: changeDue,
          upiAmount: 0,
          totalPaid: totalBill,
        };
      } else if (paymentMode === "upi") {
        paymentDetails = {
          method: "upi",
          cashAmount: 0,
          upiAmount: totalBill,
          totalPaid: totalBill,
        };
      } else {
        paymentDetails = {
          method: "split",
          cashAmount: Math.round(cashReceived * 100) / 100,
          cashReceived,
          changeReturned: 0,
          upiAmount: Math.round(upiAmount * 100) / 100,
          totalPaid: totalBill,
        };
      }

      onCompletePayment(paymentDetails);

      if (paymentMode === "cash" && changeDue > 0) {
        toast.success(
          `Payment settled! Return ₹${changeDue.toFixed(2)} change to customer.`,
          { duration: 4500 }
        );
      } else {
        toast.success(
          `Payment of ₹${totalBill.toFixed(2)} completed successfully!`
        );
      }
    } catch (err) {
      submittedRef.current = false;
      setIsSubmitting(false);
      console.error("Inline payment completion failed:", err);
      toast.error("Failed to complete payment. Please try again.");
    }
  }, [
    isSubmitting,
    isPaymentValid,
    paymentMode,
    totalBill,
    cashReceived,
    changeDue,
    upiAmount,
    onCompletePayment,
  ]);

  // POS keyboard shortcuts active during inline checkout (F4 cycles method, Ctrl/Cmd+Enter completes stage)
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (
        hasOpenBlockingOverlay() ||
        Boolean(document.getElementById("pos-shortcuts-panel"))
      ) {
        return;
      }

      if (
        event.key === "F4" &&
        !event.ctrlKey &&
        !event.metaKey &&
        !event.altKey &&
        stage === "payment" &&
        !isSubmitting
      ) {
        const target = event.target;
        const inPaymentNumberBox =
          target instanceof HTMLElement &&
          Boolean(target.closest("#inline-checkout-payment-inputs"));
        if (isEditableKeyboardTarget(target) && !inPaymentNumberBox) {
          return;
        }

        event.preventDefault();
        const nextMode: PaymentMethod =
          paymentMode === "cash"
            ? "upi"
            : paymentMode === "upi"
            ? "split"
            : "cash";
        handleModeChange(nextMode);
        return;
      }

      if (
        event.key === "Enter" &&
        (event.ctrlKey || event.metaKey) &&
        !event.altKey &&
        !isSubmitting
      ) {
        if (isEditableKeyboardTarget(event.target)) return;

        if (stage === "payment" && isPaymentValid) {
          event.preventDefault();
          handleProceedToConfirmation();
        } else if (stage === "confirm" && isPaymentValid) {
          event.preventDefault();
          handleConfirmAndComplete();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    stage,
    paymentMode,
    isSubmitting,
    isPaymentValid,
    handleModeChange,
    handleProceedToConfirmation,
    handleConfirmAndComplete,
  ]);

  const modeLabel =
    paymentMode === "cash"
      ? "Cash"
      : paymentMode === "upi"
      ? "UPI"
      : "Split (Cash + UPI)";

  const confirmationReceived =
    paymentMode === "cash"
      ? cashReceived
      : paymentMode === "upi"
      ? totalBill
      : splitTotalPaid;

  const confirmationChange = paymentMode === "cash" ? changeDue : 0;

  if (stage === "confirm") {
    return (
      <div
        key="stage-confirm"
        className="animate-panel-enter flex min-h-0 flex-1 flex-col overflow-hidden"
      >
        {/* Confirmation Header */}
        <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-[#343A40]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/80 bg-red-50 text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              <HandCoins size={16} />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Payment Confirmation
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Verify amounts before finalizing bill
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onStageChange("payment")}
            disabled={isSubmitting}
            className="h-7.5 gap-1 px-2 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
          >
            <ArrowLeft size={13} />
            <span>Edit</span>
          </Button>
        </div>

        {/* Confirmation Details */}
        <div className="erp-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
          {/* Selected Items Mini Summary */}
          <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2 text-xs dark:border-[#343A40] dark:bg-[#191C20]">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-600 dark:text-slate-300">
                Order Items ({totalQuantity}{" "}
                {totalQuantity === 1 ? "qty" : "qtys"})
              </span>
              <span className="font-bold text-slate-900 dark:text-white financial-value">
                ₹{totalBill.toFixed(2)}
              </span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
              {items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}
            </p>
          </div>

          {/* Settlement Breakdown Card */}
          <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-3.5 text-xs shadow-2xs dark:border-[#343A40] dark:bg-[#141619]">
            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-500 dark:text-slate-400">
                Bill Total
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-white financial-value">
                ₹{totalBill.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-500 dark:text-slate-400">
                Payment Method
              </span>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-bold text-slate-800 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-100">
                {modeLabel}
              </span>
            </div>

            {(paymentMode === "cash" || paymentMode === "split") && (
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  Cash Received
                </span>
                <span className="font-bold text-slate-900 dark:text-white financial-value">
                  ₹{cashReceived.toFixed(2)}
                </span>
              </div>
            )}

            {(paymentMode === "upi" || paymentMode === "split") && (
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  UPI Amount
                </span>
                <span className="font-bold text-slate-900 dark:text-white financial-value">
                  ₹
                  {(paymentMode === "upi" ? totalBill : upiAmount).toFixed(2)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between">
              <span className="font-medium text-slate-500 dark:text-slate-400">
                Change Returned
              </span>
              <span
                className={cn(
                  "font-bold financial-value",
                  confirmationChange > 0
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-slate-700 dark:text-slate-300"
                )}
              >
                ₹{confirmationChange.toFixed(2)}
              </span>
            </div>

            <div className="flex items-baseline justify-between border-t border-slate-200 pt-2.5 dark:border-[#343A40]">
              <span className="font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100">
                Amount Settled
              </span>
              <span className="text-xl font-extrabold text-[#991B1B] dark:text-red-400 financial-value">
                ₹{totalBill.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            {paymentMode === "cash" && changeDue > 0 ? (
              <>
                Collect <strong>₹{cashReceived.toFixed(2)}</strong> and return{" "}
                <strong className="underline">₹{changeDue.toFixed(2)}</strong>{" "}
                change to customer.
              </>
            ) : paymentMode === "cash" ? (
              <>
                Collect exact cash of <strong>₹{cashReceived.toFixed(2)}</strong>{" "}
                from customer.
              </>
            ) : paymentMode === "upi" ? (
              <>
                Confirm <strong>₹{totalBill.toFixed(2)}</strong> received via
                UPI before completing.
              </>
            ) : (
              <>
                Split matched (₹{confirmationReceived.toFixed(2)}). Ready to
                complete bill.
              </>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="shrink-0 flex items-center gap-2.5 border-t border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-[#343A40] dark:bg-[#191C20]">
          <Button
            type="button"
            variant="outline"
            onClick={() => onStageChange("payment")}
            disabled={isSubmitting}
            className="h-10 flex-1 gap-1.5 text-xs font-semibold"
          >
            <ArrowLeft size={14} />
            <span>Back / Edit Payment</span>
          </Button>

          <Button
            type="button"
            onClick={handleConfirmAndComplete}
            disabled={isSubmitting || !isPaymentValid}
            className="h-10 flex-1 gap-1.5 bg-[#991B1B] text-xs font-bold text-white shadow-xs hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
          >
            {isSubmitting ? (
              <span>Processing...</span>
            ) : (
              <>
                <CheckCircle2 size={15} />
                <span>Confirm &amp; Complete</span>
                <ShortcutHint
                  keys={[modKey, "↵"]}
                  variant="primary"
                  className="ml-0.5 hidden sm:inline-flex"
                />
              </>
            )}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      key="stage-payment"
      className="animate-panel-enter flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* Payment Header */}
      <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-[#343A40]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/80 bg-red-50 text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
            <Wallet size={16} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                Payment
              </h3>
              <span className="rounded-md border border-red-200/80 bg-red-50 px-1.5 py-0.5 text-[11px] font-extrabold text-[#991B1B] financial-value dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                ₹{totalBill.toFixed(2)}
              </span>
            </div>
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400 financial-value">
              {totalQuantity} {totalQuantity === 1 ? "item" : "items"} · Choose
              method
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onStageChange("bill")}
          className="h-8 shrink-0 gap-1 px-2.5 text-xs font-semibold"
        >
          <ArrowLeft size={13} />
          <span>Back to Bill</span>
        </Button>
      </div>

      {/* Scrollable Inline Checkout Body */}
      <div className="erp-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-4">
        {/* Compact Visible Order Items & Total Strip */}
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 text-xs dark:border-[#343A40] dark:bg-[#191C20]">
          <div className="erp-scroll max-h-20 space-y-1 overflow-y-auto pr-1">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 text-[11.5px]"
              >
                <span className="truncate text-slate-700 dark:text-slate-200">
                  <strong className="financial-value">{item.quantity}×</strong>{" "}
                  {item.name}
                </span>
                <span className="shrink-0 font-semibold text-slate-900 dark:text-white financial-value">
                  ₹{(item.price * item.quantity).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-2 flex items-baseline justify-between border-t border-slate-200/80 pt-2 dark:border-[#343A40]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Total Payable
            </span>
            <span className="text-lg font-extrabold text-[#991B1B] dark:text-red-400 financial-value">
              ₹{totalBill.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Payment Method Segmented Selector */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Payment Method
            </span>
            <span className="hidden items-center gap-1 text-[10.5px] font-medium text-slate-500 dark:text-slate-400 sm:inline-flex">
              <span>Cycle</span>
              <ShortcutHint keys={["F4"]} />
            </span>
          </div>

          <div
            className="grid grid-cols-3 gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-[#343A40] dark:bg-[#141619]"
            role="group"
            aria-label="Payment method (press F4 to cycle)"
          >
            {[
              { id: "cash", label: "Cash", icon: Coins },
              { id: "upi", label: "UPI", icon: Smartphone },
              { id: "split", label: "Split Payment", icon: Layers },
            ].map(({ id, label, icon: Icon }) => {
              const isSelected = paymentMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleModeChange(id as PaymentMethod)}
                  className={cn(
                    "flex cursor-pointer items-center justify-center gap-1 rounded-lg px-1 py-2 text-[10.5px] font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] sm:px-1.5 sm:text-[11.5px]",
                    isSelected
                      ? "bg-[#991B1B] text-white shadow-xs dark:bg-[#B91C1C]"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#1E2226] dark:hover:text-white"
                  )}
                >
                  <Icon size={13} className="shrink-0" />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div id="inline-checkout-payment-inputs" className="space-y-2.5">
        {/* 1. CASH CONTROLS */}
        {paymentMode === "cash" && (
          <div className="space-y-2.5">
            <div className="space-y-1.5">
              <label
                htmlFor="inline-cash-input"
                className="flex items-center justify-between text-xs font-semibold text-slate-800 dark:text-slate-100"
              >
                <span>
                  Cash Received <span className="text-red-500">*</span>
                </span>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 financial-value">
                  Payable: ₹{totalBill.toFixed(2)}
                </span>
              </label>

              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-bold text-slate-400">
                  ₹
                </span>
                <Input
                  id="inline-cash-input"
                  ref={cashInputRef}
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0.00"
                  value={cashAmountInput}
                  onChange={(e) => {
                    setCashAmountInput(e.target.value);
                    setValidationError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleProceedToConfirmation();
                    }
                  }}
                  className={cn(
                    "h-10 bg-white pl-7 pr-8 text-base font-bold financial-value dark:bg-[#141619]",
                    (validationError || isCashUnderpaid) &&
                      (cashReceived <= 0 || isCashUnderpaid)
                      ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                      : ""
                  )}
                />
                {cashAmountInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setCashAmountInput("");
                      setValidationError("");
                      cashInputRef.current?.focus();
                    }}
                    aria-label="Clear cash received"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Dynamic Quick Amount Buttons */}
            <div className="flex flex-wrap items-center gap-1.5">
              {quickTenderOptions.map((opt) => {
                const isOptActive = Math.abs(cashReceived - opt) < 0.001;
                const isExact = Math.abs(opt - totalBill) < 0.001;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      setCashAmountInput(opt.toFixed(2));
                      setValidationError("");
                    }}
                    className={cn(
                      "cursor-pointer rounded-md border px-2.5 py-1 text-[11.5px] font-bold financial-value transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20]",
                      isOptActive
                        ? "border-[#991B1B] bg-[#991B1B] text-white shadow-xs dark:border-[#B91C1C] dark:bg-[#B91C1C]"
                        : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50/70 hover:text-[#991B1B] dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200 dark:hover:border-red-900/50 dark:hover:text-red-400"
                    )}
                  >
                    {isExact
                      ? `Exact ₹${formatCurrencyLabel(opt)}`
                      : `₹${formatCurrencyLabel(opt)}`}
                  </button>
                );
              })}
            </div>

            {/* Change / Validation Readout */}
            {hasCashChange ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2.5 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                  <HandCoins size={15} />
                  <span>Change to Return</span>
                </div>
                <span className="text-lg font-extrabold text-emerald-700 dark:text-emerald-300 financial-value">
                  ₹{changeDue.toFixed(2)}
                </span>
              </div>
            ) : isCashExact ? (
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/35 dark:text-emerald-200">
                <span className="flex items-center gap-1.5 font-semibold">
                  <CheckCircle2 size={14} className="text-emerald-600 dark:text-emerald-400" />
                  Exact Cash Received
                </span>
                <span className="font-bold financial-value">₹0.00 Change</span>
              </div>
            ) : isCashUnderpaid ? (
              <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                <span className="flex items-center gap-1.5 font-semibold">
                  <AlertCircle size={14} className="text-red-600 dark:text-red-400" />
                  Insufficient · Remaining Due
                </span>
                <span className="font-bold text-red-700 dark:text-red-300 financial-value">
                  ₹{cashRemaining.toFixed(2)}
                </span>
              </div>
            ) : null}
          </div>
        )}

        {/* 2. UPI CONTROLS */}
        {paymentMode === "upi" && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs dark:border-[#343A40] dark:bg-[#191C20]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                <Smartphone
                  size={15}
                  className="text-[#991B1B] dark:text-red-400"
                />
                <span>UPI Payment (GPay / PhonePe / Paytm)</span>
              </div>
              <Badge variant="info" className="font-bold financial-value">
                ₹{totalBill.toFixed(2)}
              </Badge>
            </div>
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              Ask the customer to scan the counter UPI QR code and verify the
              received confirmation on your device before confirming.
            </p>
          </div>
        )}

        {/* 3. SPLIT PAYMENT CONTROLS */}
        {paymentMode === "split" && (
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-[#343A40] dark:bg-[#191C20]">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="inline-split-cash"
                    className="text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    Cash Amount <span className="text-red-500">*</span>
                  </label>
                  {upiAmount > 0 && upiAmount < totalBill && (
                    <button
                      type="button"
                      onClick={() => {
                        setCashAmountInput((totalBill - upiAmount).toFixed(2));
                        setValidationError("");
                      }}
                      className="cursor-pointer text-[10px] font-semibold text-[#991B1B] hover:underline dark:text-red-400"
                    >
                      Fill rest
                    </button>
                  )}
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    ₹
                  </span>
                  <Input
                    id="inline-split-cash"
                    ref={splitCashInputRef}
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={cashAmountInput}
                    onChange={(e) => {
                      setCashAmountInput(e.target.value);
                      setValidationError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleProceedToConfirmation();
                      }
                    }}
                    className={cn(
                      "h-9 bg-white pl-6 text-xs font-bold financial-value dark:bg-[#141619]",
                      (splitExcess > 0 || (cashReceived <= 0 && upiAmount > 0)) &&
                        "border-red-500"
                    )}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="inline-split-upi"
                    className="text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                  >
                    UPI Amount <span className="text-red-500">*</span>
                  </label>
                  {cashReceived > 0 && cashReceived < totalBill && (
                    <button
                      type="button"
                      onClick={() => {
                        setUpiAmountInput((totalBill - cashReceived).toFixed(2));
                        setValidationError("");
                      }}
                      className="cursor-pointer text-[10px] font-semibold text-[#991B1B] hover:underline dark:text-red-400"
                    >
                      Fill rest
                    </button>
                  )}
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    ₹
                  </span>
                  <Input
                    id="inline-split-upi"
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0.00"
                    value={upiAmountInput}
                    onChange={(e) => {
                      setUpiAmountInput(e.target.value);
                      setValidationError("");
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleProceedToConfirmation();
                      }
                    }}
                    className={cn(
                      "h-9 bg-white pl-6 text-xs font-bold financial-value dark:bg-[#141619]",
                      (splitExcess > 0 || (upiAmount <= 0 && cashReceived > 0)) &&
                        "border-red-500"
                    )}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[11px] font-semibold financial-value dark:border-[#343A40]">
              <span className="text-slate-600 dark:text-slate-300">
                Total Entered: ₹{splitTotalPaid.toFixed(2)}
              </span>

              {isSplitMatched ? (
                <span className="text-emerald-700 dark:text-emerald-400">
                  Matched · ₹0.00 Due
                </span>
              ) : splitExcess > 0 ? (
                <span className="text-red-600 dark:text-red-400">
                  Exceeds by ₹{splitExcess.toFixed(2)}
                </span>
              ) : (
                <span className="text-red-600 dark:text-red-400">
                  Remaining Due: ₹{splitRemaining.toFixed(2)}
                </span>
              )}
            </div>

            {(splitTotalPaid > 0 || validationError) && !isSplitMatched && (
              <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                {cashReceived <= 0 || upiAmount <= 0
                  ? "Enter both Cash and UPI amounts greater than ₹0."
                  : splitExcess > 0
                  ? `Cash + UPI (₹${splitTotalPaid.toFixed(2)}) must equal exact bill total (₹${totalBill.toFixed(2)}).`
                  : `Add ₹${splitRemaining.toFixed(2)} more to match bill total.`}
              </p>
            )}
          </div>
        )}

        {validationError && paymentMode !== "split" && (
          <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
            <AlertCircle size={14} className="shrink-0" />
            <span>{validationError}</span>
          </div>
        )}
        </div>
      </div>

      {/* Pinned Proceed Action Footer */}
      <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/70 p-3.5 dark:border-[#343A40] dark:bg-[#191C20]">
        <Button
          type="button"
          onClick={handleProceedToConfirmation}
          disabled={isSubmitting || !isPaymentValid}
          className="h-10.5 w-full gap-1.5 bg-[#991B1B] text-xs font-bold text-white shadow-xs hover:bg-[#7A1216] sm:text-sm dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
        >
          {paymentMode === "upi" ? (
            <>
              <CheckCircle2 size={15} />
              <span>Confirm UPI Payment · ₹{totalBill.toFixed(2)}</span>
              <ArrowRight size={14} />
              <ShortcutHint
                keys={[modKey, "↵"]}
                variant="primary"
                className="ml-0.5 hidden sm:inline-flex"
              />
            </>
          ) : paymentMode === "split" ? (
            isSplitMatched ? (
              <>
                <CheckCircle2 size={15} />
                <span>Confirm Split Payment · ₹{totalBill.toFixed(2)}</span>
                <ArrowRight size={14} />
                <ShortcutHint
                  keys={[modKey, "↵"]}
                  variant="primary"
                  className="ml-0.5 hidden sm:inline-flex"
                />
              </>
            ) : (
              <span>
                {splitExcess > 0
                  ? `Split Exceeds Bill by ₹${splitExcess.toFixed(2)}`
                  : `Split Due: ₹${splitRemaining.toFixed(2)}`}
              </span>
            )
          ) : hasCashChange ? (
            <>
              <HandCoins size={15} />
              <span>Confirm Payment · Return ₹{changeDue.toFixed(2)}</span>
              <ArrowRight size={14} />
              <ShortcutHint
                keys={[modKey, "↵"]}
                variant="primary"
                className="ml-0.5 hidden sm:inline-flex"
              />
            </>
          ) : isCashEmpty ? (
            <span>Enter Cash Received to Confirm</span>
          ) : isCashUnderpaid ? (
            <span>Insufficient Cash · ₹{cashRemaining.toFixed(2)} Due</span>
          ) : (
            <>
              <CheckCircle2 size={15} />
              <span>Confirm Payment · ₹{totalBill.toFixed(2)}</span>
              <ArrowRight size={14} />
              <ShortcutHint
                keys={[modKey, "↵"]}
                variant="primary"
                className="ml-0.5 hidden sm:inline-flex"
              />
            </>
          )}
        </Button>
      </div>
    </div>
  );
}

/**
 * Inline Receipt Completion panel inside the Billing Counter after settled checkout.
 */
export function InlineReceiptPanel({ bill, onNewBill }: InlineReceiptPanelProps) {
  const [paperFormat, handleFormatChange] = useReceiptPaperFormat();
  const modKey = useModifierKeyLabel();

  return (
    <div
      key="stage-receipt"
      className="animate-panel-enter flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      {/* Inline Receipt Header + Paper Format Toggle */}
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 px-4 py-3 dark:border-[#343A40]">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400">
            <CheckCircle2 size={16} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Bill Completed
            </h3>
            <p className="truncate text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 financial-value">
              {bill.billNumber}
            </p>
          </div>
        </div>

        <div
          className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-[#343A40] dark:bg-[#141619]"
          role="group"
          aria-label="Receipt print format"
        >
          {(
            [
              { id: "80mm", label: "80mm" },
              { id: "a4", label: "A4" },
            ] as const
          ).map((fmt) => {
            const active = paperFormat === fmt.id;
            return (
              <button
                key={fmt.id}
                type="button"
                onClick={() => handleFormatChange(fmt.id)}
                aria-pressed={active}
                className={cn(
                  "cursor-pointer rounded-md px-2 py-1 text-[11px] font-bold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20]",
                  active
                    ? "bg-[#991B1B] text-white shadow-xs dark:bg-[#B91C1C]"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                )}
              >
                {fmt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Centered Receipt Preview Inside Billing Panel */}
      <div className="erp-scroll min-h-0 flex-1 overflow-y-auto bg-slate-100/80 p-3 dark:bg-[#141619]">
        <ReceiptDocument
          bill={bill}
          format={paperFormat}
          variant="preview"
          compactPreview
        />
      </div>

      {/* Inline Actions Footer */}
      <div className="shrink-0 flex items-center gap-2 border-t border-slate-200/80 bg-white p-3.5 dark:border-[#343A40] dark:bg-[#1E2226]">
        <Button
          type="button"
          variant="outline"
          onClick={onNewBill}
          className="h-10 flex-1 gap-1.5 text-xs font-semibold"
        >
          <Plus size={14} />
          <span>Done / New Bill</span>
        </Button>

        <Button
          type="button"
          onClick={() => triggerReceiptPrint(paperFormat)}
          className="h-10 flex-1 gap-1.5 bg-[#991B1B] text-xs font-bold text-white shadow-xs hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
        >
          <Printer size={14} />
          <span>Print Receipt</span>
          <ShortcutHint
            keys={[modKey, "P"]}
            variant="primary"
            className="ml-0.5 hidden sm:inline-flex"
          />
        </Button>
      </div>

      {/* Isolated Pure Print Sheet Portal */}
      <ReceiptPrintPortal active bill={bill} format={paperFormat} />
    </div>
  );
}
