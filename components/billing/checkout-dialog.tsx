"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Coins,
  HandCoins,
  Layers,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { checkoutPaymentSchema } from "@/lib/validations/checkout.schema";
import { cn } from "@/lib/utils";

export type PaymentMethod = "cash" | "upi" | "card" | "split";

export type PaymentDetails = {
  method: PaymentMethod;
  cashAmount: number;
  cashReceived?: number;
  changeReturned?: number;
  upiAmount: number;
  cardAmount?: number;
  totalPaid: number;
};

type CheckoutDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  total: number;
  onConfirmPayment: (payment: PaymentDetails) => void;
};

function formatCurrencyLabel(amount: number): string {
  return Number.isInteger(amount) ? amount.toFixed(0) : amount.toFixed(2);
}

export function CheckoutDialog({
  open,
  onOpenChange,
  total,
  onConfirmPayment,
}: CheckoutDialogProps) {
  const [step, setStep] = useState<"input" | "confirm">("input");
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>("cash");
  const [cashAmountInput, setCashAmountInput] = useState("");
  const [upiAmountInput, setUpiAmountInput] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cashInputRef = useRef<HTMLInputElement>(null);
  const splitCashInputRef = useRef<HTMLInputElement>(null);
  const submittedRef = useRef(false);

  const totalBill = useMemo(
    () => Math.max(0, Math.round(total * 100) / 100),
    [total]
  );

  useEffect(() => {
    if (open) {
      submittedRef.current = false;
      queueMicrotask(() => {
        setStep("input");
        setPaymentMode("cash");
        setCashAmountInput("");
        setUpiAmountInput("");
        setValidationError("");
        setIsSubmitting(false);
      });

      const timer = setTimeout(() => {
        cashInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [open]);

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
  const splitRemaining = Math.max(
    0,
    Math.round((totalBill - splitTotalPaid) * 100) / 100
  );
  const splitChangeDue = Math.max(
    0,
    Math.round((splitTotalPaid - totalBill) * 100) / 100
  );

  const isPaymentValid = useMemo(() => {
    if (totalBill <= 0) return true;
    if (paymentMode === "upi") return true;
    if (paymentMode === "cash") {
      return cashReceived > 0 && cashRemaining === 0;
    }
    if (paymentMode === "split") {
      return cashReceived > 0 && upiAmount > 0 && splitRemaining === 0;
    }
    return false;
  }, [paymentMode, totalBill, cashReceived, cashRemaining, upiAmount, splitRemaining]);

  const quickTenderOptions = useMemo(() => {
    if (totalBill <= 0) return [];

    const options = new Set<number>();
    options.add(totalBill);

    const denominations = [50, 100, 200, 500, 1000, 2000];
    for (const denom of denominations) {
      if (denom > totalBill) {
        options.add(denom);
      }
    }

    const next100 = Math.ceil(totalBill / 100) * 100;
    if (next100 > totalBill) options.add(next100);

    const next500 = Math.ceil(totalBill / 500) * 500;
    if (next500 > totalBill) options.add(next500);

    return Array.from(options)
      .sort((a, b) => a - b)
      .slice(0, 4);
  }, [totalBill]);

  const handleModeChange = (mode: PaymentMethod) => {
    setPaymentMode(mode);
    setCashAmountInput("");
    setUpiAmountInput("");
    setValidationError("");
    setStep("input");

    if (mode === "cash") {
      setTimeout(() => cashInputRef.current?.focus(), 60);
    } else if (mode === "split") {
      setTimeout(() => splitCashInputRef.current?.focus(), 60);
    }
  };

  const handleCashChange = (value: string) => {
    setCashAmountInput(value);
    setValidationError("");

    if (paymentMode === "split") {
      const entered = Number(value) || 0;
      if (entered > 0 && entered < totalBill) {
        setUpiAmountInput((totalBill - entered).toFixed(2));
      } else if (value.trim() === "") {
        setUpiAmountInput("");
      }
    }
  };

  const handleUpiChange = (value: string) => {
    setUpiAmountInput(value);
    setValidationError("");

    if (paymentMode === "split") {
      const entered = Number(value) || 0;
      if (entered > 0 && entered < totalBill) {
        setCashAmountInput((totalBill - entered).toFixed(2));
      } else if (value.trim() === "") {
        setCashAmountInput("");
      }
    }
  };

  const handleProceedToConfirmation = () => {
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
    setStep("confirm");
  };

  const executeFinalPayment = () => {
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
          cashAmount: Math.max(0, Math.min(cashReceived, totalBill - upiAmount)),
          cashReceived,
          changeReturned: splitChangeDue,
          upiAmount,
          totalPaid: totalBill,
        };
      }

      onConfirmPayment(paymentDetails);

      if (paymentMode === "cash" && changeDue > 0) {
        toast.success(
          `Payment received! Return ₹${changeDue.toFixed(
            2
          )} change to customer.`,
          { duration: 5000 }
        );
      } else {
        toast.success(
          `Payment of ₹${totalBill.toFixed(2)} completed successfully!`
        );
      }

      onOpenChange(false);
      setStep("input");
    } catch (err) {
      submittedRef.current = false;
      setIsSubmitting(false);
      console.error("Payment confirmation failed:", err);
      toast.error("Failed to complete payment. Please try again.");
    }
  };

  const modeDisplayLabel =
    paymentMode === "cash"
      ? "Cash"
      : paymentMode === "upi"
      ? "UPI Transfer"
      : "Split (Cash + UPI)";

  const confirmationReceivedTotal =
    paymentMode === "cash"
      ? cashReceived
      : paymentMode === "upi"
      ? totalBill
      : splitTotalPaid;

  const confirmationChangeDue =
    paymentMode === "cash"
      ? changeDue
      : paymentMode === "split"
      ? splitChangeDue
      : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-5 sm:max-w-[465px]">
        {step === "input" ? (
          <div className="space-y-4">
            <DialogHeader className="border-b border-slate-200 p-0 pb-3 pr-9 dark:border-[#343A40]">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  <Wallet size={18} />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-base font-bold text-slate-900 dark:text-white">
                    Process Payment
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                    Select payment channel &amp; verify tendered amount
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {/* Dedicated Total Payable Strip (clear of dialog close button) */}
            <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200/80 bg-red-50/75 px-3.5 py-2.5 dark:border-red-900/50 dark:bg-red-950/30">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
                Total Payable
              </span>
              <span className="text-2xl font-extrabold tracking-tight text-[#991B1B] dark:text-red-400 financial-value">
                ₹{totalBill.toFixed(2)}
              </span>
            </div>

            {/* Payment Channel Tabs */}
            <div
              className="grid grid-cols-3 gap-1.5 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-[#343A40] dark:bg-[#141619]"
              role="group"
              aria-label="Payment method"
            >
              {[
                { id: "cash", label: "Cash", icon: Coins },
                { id: "upi", label: "UPI", icon: Smartphone },
                { id: "split", label: "Split", icon: Layers },
              ].map(({ id, label, icon: Icon }) => {
                const isSelected = paymentMode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleModeChange(id as PaymentMethod)}
                    className={cn(
                      "flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-all",
                      isSelected
                        ? "bg-[#991B1B] text-white shadow-xs dark:bg-[#B91C1C]"
                        : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#1E2226] dark:hover:text-white"
                    )}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* 1. CASH MODE */}
            {paymentMode === "cash" && (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="cash-amount-input"
                      className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-100"
                    >
                      <Coins
                        size={13}
                        className="text-[#991B1B] dark:text-red-400"
                      />
                      <span>Cash Received</span>
                      <span className="font-bold text-red-500">*</span>
                    </label>
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 financial-value">
                      Bill: <strong>₹{totalBill.toFixed(2)}</strong>
                    </span>
                  </div>

                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-base font-bold text-slate-400">
                      ₹
                    </span>
                    <Input
                      id="cash-amount-input"
                      ref={cashInputRef}
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0.00"
                      value={cashAmountInput}
                      onChange={(e) => handleCashChange(e.target.value)}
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
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                        title="Clear"
                        aria-label="Clear cash amount"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Tender Denominations */}
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="mr-0.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    Quick:
                  </span>
                  {quickTenderOptions.map((opt) => {
                    const isOptActive = Math.abs(cashReceived - opt) < 0.001;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          setCashAmountInput(opt.toFixed(2));
                          setValidationError("");
                        }}
                        className={cn(
                          "cursor-pointer rounded-md border px-2.5 py-1 text-xs font-bold financial-value transition-all",
                          isOptActive
                            ? "border-[#991B1B] bg-[#991B1B] text-white shadow-xs dark:border-[#B91C1C] dark:bg-[#B91C1C]"
                            : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50/70 hover:text-[#991B1B] dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200 dark:hover:border-red-900/50 dark:hover:text-red-400"
                        )}
                      >
                        {Math.abs(opt - totalBill) < 0.001
                          ? `Exact ₹${formatCurrencyLabel(opt)}`
                          : `₹${formatCurrencyLabel(opt)}`}
                      </button>
                    );
                  })}
                </div>

                {/* Change / Balance Readout */}
                {hasCashChange ? (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 dark:border-emerald-900/60 dark:bg-emerald-950/40">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                        <HandCoins size={15} />
                        <span>Change to Return</span>
                      </div>
                      <span className="text-xl font-extrabold text-emerald-700 dark:text-emerald-300 financial-value">
                        ₹{changeDue.toFixed(2)}
                      </span>
                    </div>
                    <div className="mt-1.5 flex justify-between border-t border-emerald-200/70 pt-1.5 text-[11px] font-medium text-emerald-800 financial-value dark:border-emerald-900/50 dark:text-emerald-200">
                      <span>Collect: ₹{cashReceived.toFixed(2)}</span>
                      <span>Return: ₹{changeDue.toFixed(2)}</span>
                    </div>
                  </div>
                ) : isCashExact ? (
                  <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/80 p-3 text-xs text-blue-900 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <CheckCircle2
                        size={15}
                        className="text-blue-600 dark:text-blue-400"
                      />
                      <span>Exact Cash Received</span>
                    </div>
                    <span className="font-bold financial-value">
                      ₹0.00 Change
                    </span>
                  </div>
                ) : isCashUnderpaid ? (
                  <div className="flex items-center justify-between rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                    <div className="flex items-center gap-1.5 font-semibold">
                      <AlertCircle
                        size={15}
                        className="text-red-600 dark:text-red-400"
                      />
                      <span>Insufficient Cash · Remaining Due</span>
                    </div>
                    <span className="font-bold text-red-700 dark:text-red-300 financial-value">
                      ₹{cashRemaining.toFixed(2)}
                    </span>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-2.5 text-center text-xs text-slate-500 dark:border-[#343A40] dark:bg-[#141619] dark:text-slate-400">
                    Enter cash tendered or select a quick amount above.
                  </div>
                )}
              </div>
            )}

            {/* 2. UPI MODE */}
            {paymentMode === "upi" && (
              <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs dark:border-blue-900/60 dark:bg-blue-950/35">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 font-bold text-blue-900 dark:text-blue-200">
                    <Smartphone
                      size={16}
                      className="text-blue-600 dark:text-blue-400"
                    />
                    <span>UPI Transfer (GPay / PhonePe / Paytm)</span>
                  </div>
                  <Badge variant="info" className="font-bold financial-value">
                    ₹{totalBill.toFixed(2)}
                  </Badge>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
                  Verify the customer&apos;s UPI confirmation message before
                  finalizing the bill.
                </p>
              </div>
            )}

            {/* 3. SPLIT MODE */}
            {paymentMode === "split" && (
              <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs dark:border-[#343A40] dark:bg-[#141619]">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="split-cash-input"
                      className="flex items-center gap-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <span>Cash Amount</span>
                      <span className="font-bold text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        ₹
                      </span>
                      <Input
                        id="split-cash-input"
                        ref={splitCashInputRef}
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0.00"
                        value={cashAmountInput}
                        onChange={(e) => handleCashChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleProceedToConfirmation();
                          }
                        }}
                        className={cn(
                          "h-9 bg-white pl-6 text-xs font-bold financial-value dark:bg-[#1E2226]",
                          (validationError || splitRemaining > 0) &&
                            cashReceived <= 0
                            ? "border-red-500"
                            : ""
                        )}
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label
                      htmlFor="split-upi-input"
                      className="flex items-center gap-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-200"
                    >
                      <span>UPI Amount</span>
                      <span className="font-bold text-red-500">*</span>
                    </label>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                        ₹
                      </span>
                      <Input
                        id="split-upi-input"
                        type="number"
                        min="0"
                        step="any"
                        placeholder="0.00"
                        value={upiAmountInput}
                        onChange={(e) => handleUpiChange(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleProceedToConfirmation();
                          }
                        }}
                        className={cn(
                          "h-9 bg-white pl-6 text-xs font-bold financial-value dark:bg-[#1E2226]",
                          (validationError || splitRemaining > 0) &&
                            upiAmount <= 0
                            ? "border-red-500"
                            : ""
                        )}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200 pt-2 text-[11px] font-semibold financial-value dark:border-[#343A40]">
                  <span className="text-slate-600 dark:text-slate-300">
                    Entered: ₹{splitTotalPaid.toFixed(2)} / ₹
                    {totalBill.toFixed(2)}
                  </span>
                  {splitRemaining > 0 ? (
                    <span className="text-red-600 dark:text-red-400">
                      Remaining Due: ₹{splitRemaining.toFixed(2)}
                    </span>
                  ) : splitChangeDue > 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Change: ₹{splitChangeDue.toFixed(2)}
                    </span>
                  ) : (
                    <span className="text-emerald-700 dark:text-emerald-400">
                      Exact Split Matched
                    </span>
                  )}
                </div>
              </div>
            )}

            {validationError && (
              <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-2.5 text-xs font-semibold text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
                <AlertCircle size={14} className="shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            <Button
              type="button"
              onClick={handleProceedToConfirmation}
              disabled={isSubmitting || !isPaymentValid}
              className="h-10 w-full gap-1.5 text-xs font-bold shadow-xs sm:text-sm"
            >
              {hasCashChange ? (
                <>
                  <HandCoins size={16} />
                  <span>
                    Proceed &amp; Return Balance (₹{changeDue.toFixed(2)})
                  </span>
                  <ArrowRight size={14} />
                </>
              ) : isCashUnderpaid && paymentMode === "cash" ? (
                <>
                  <AlertCircle size={16} />
                  <span>
                    Insufficient Cash (₹{cashRemaining.toFixed(2)} Due)
                  </span>
                </>
              ) : isCashEmpty && paymentMode === "cash" ? (
                <span>Enter Cash Received to Continue</span>
              ) : paymentMode === "split" && !isPaymentValid ? (
                <span>
                  {splitRemaining > 0
                    ? `Split Due: ₹${splitRemaining.toFixed(2)}`
                    : "Enter Cash & UPI Amounts"}
                </span>
              ) : (
                <>
                  <CheckCircle2 size={16} />
                  <span>Review Payment · ₹{totalBill.toFixed(2)}</span>
                  <ArrowRight size={14} />
                </>
              )}
            </Button>
          </div>
        ) : (
          /* ================= STEP 2: PAYMENT CONFIRMATION ================= */
          <div className="space-y-4">
            <DialogHeader className="border-b border-slate-200 p-0 pb-3 pr-9 dark:border-[#343A40]">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  <HandCoins size={18} />
                </div>
                <div>
                  <DialogTitle className="text-base font-bold text-slate-900 dark:text-white">
                    Payment Confirmation
                  </DialogTitle>
                  <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                    Verify settled amounts before completing invoice.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs dark:border-[#343A40] dark:bg-[#141619]">
              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-500 dark:text-slate-400">
                  Payment Method
                </span>
                <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-800 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-100">
                  {modeDisplayLabel}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-600 dark:text-slate-400">
                  Bill Total
                </span>
                <span className="text-sm font-bold text-slate-900 dark:text-white financial-value">
                  ₹{totalBill.toFixed(2)}
                </span>
              </div>

              {paymentMode === "cash" && (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-600 dark:text-slate-400">
                    Cash Received
                  </span>
                  <span className="text-sm font-bold text-slate-900 dark:text-white financial-value">
                    ₹{cashReceived.toFixed(2)}
                  </span>
                </div>
              )}

              {paymentMode === "upi" && (
                <div className="flex items-center justify-between">
                  <span className="font-medium text-slate-600 dark:text-slate-400">
                    UPI Received
                  </span>
                  <span className="text-sm font-bold text-blue-700 dark:text-blue-400 financial-value">
                    ₹{totalBill.toFixed(2)}
                  </span>
                </div>
              )}

              {paymentMode === "split" && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-600 dark:text-slate-400">
                      Cash Tendered
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white financial-value">
                      ₹{cashReceived.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-600 dark:text-slate-400">
                      UPI Received
                    </span>
                    <span className="font-bold text-slate-900 dark:text-white financial-value">
                      ₹{upiAmount.toFixed(2)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-600 dark:text-slate-400">
                      Total Received
                    </span>
                    <span className="text-sm font-bold text-slate-900 dark:text-white financial-value">
                      ₹{confirmationReceivedTotal.toFixed(2)}
                    </span>
                  </div>
                </>
              )}

              <div className="flex items-center justify-between border-t border-slate-200 pt-2.5 dark:border-[#343A40]">
                <span className="font-bold uppercase tracking-wide text-slate-800 dark:text-slate-200">
                  {confirmationChangeDue > 0
                    ? "Balance to Return"
                    : "Remaining Balance"}
                </span>
                <span
                  className={cn(
                    "text-xl font-extrabold financial-value",
                    confirmationChangeDue > 0
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-slate-900 dark:text-white"
                  )}
                >
                  ₹{confirmationChangeDue.toFixed(2)}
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
                  UPI transfer.
                </>
              ) : splitChangeDue > 0 ? (
                <>
                  Collect ₹{confirmationReceivedTotal.toFixed(2)} split payment
                  and return <strong>₹{splitChangeDue.toFixed(2)}</strong>{" "}
                  change.
                </>
              ) : (
                <>Split payment verified. Ready to complete invoice.</>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep("input")}
                disabled={isSubmitting}
                className="h-10 flex-1 gap-1.5 border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-[#343A40] dark:text-slate-200 dark:hover:bg-[#252A30]"
              >
                <ArrowLeft size={14} />
                <span>Back / Edit</span>
              </Button>

              <Button
                type="button"
                onClick={executeFinalPayment}
                disabled={isSubmitting || !isPaymentValid}
                className="h-10 flex-1 gap-1.5 bg-[#991B1B] text-xs font-bold text-white shadow-xs hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
              >
                {isSubmitting ? (
                  <span>Processing...</span>
                ) : (
                  <>
                    <CheckCircle2 size={15} />
                    <span>Confirm &amp; Complete</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
