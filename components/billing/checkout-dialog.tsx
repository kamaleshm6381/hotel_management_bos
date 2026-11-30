"use client";

import { useEffect, useMemo, useState, useRef } from "react";
import {
  Coins,
  AlertCircle,
  CheckCircle2,
  Wallet,
  Smartphone,
  Layers,
  HandCoins,
  ArrowRight,
  ArrowLeft,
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

export function CheckoutDialog({
  open,
  onOpenChange,
  total,
  onConfirmPayment,
}: CheckoutDialogProps) {
  // Step 1: "input" (cashier enters payment), Step 2: "confirm" (verification screen)
  const [step, setStep] = useState<"input" | "confirm">("input");
  const [paymentMode, setPaymentMode] = useState<PaymentMethod>("cash");
  const [cashAmountInput, setCashAmountInput] = useState("");
  const [upiAmountInput, setUpiAmountInput] = useState("");
  const [validationError, setValidationError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const cashInputRef = useRef<HTMLInputElement>(null);

  // Preserve positive total
  const totalBill = useMemo(() => Math.max(0, Math.round(total * 100) / 100), [total]);

  // Reset payment state whenever the dialog opens
  useEffect(() => {
    if (open) {
      setStep("input");
      setPaymentMode("cash");
      setCashAmountInput("");
      setUpiAmountInput("");
      setValidationError("");
      setIsSubmitting(false);

      // Auto-focus cash input
      setTimeout(() => {
        cashInputRef.current?.focus();
      }, 100);
    }
  }, [open]);

  // Numeric parsing
  const cashReceived = Math.max(0, Number(cashAmountInput) || 0);
  const upiAmount = Math.max(0, Number(upiAmountInput) || 0);

  // Cash Calculations
  const changeDue = Math.max(0, Math.round((cashReceived - totalBill) * 100) / 100);
  const cashRemaining = Math.max(0, Math.round((totalBill - cashReceived) * 100) / 100);
  const isCashExact = cashReceived > 0 && Math.abs(cashReceived - totalBill) < 0.001;
  const hasCashChange = cashReceived > totalBill;
  const isCashUnderpaid = cashReceived > 0 && cashReceived < totalBill;
  const isCashEmpty = cashAmountInput.trim() === "" || cashReceived <= 0;

  // Split Calculations
  const splitTotalPaid = cashReceived + upiAmount;
  const splitRemaining = Math.max(0, Math.round((totalBill - splitTotalPaid) * 100) / 100);
  const splitChangeDue = Math.max(0, Math.round((splitTotalPaid - totalBill) * 100) / 100);

  // Validation rules
  const isValidPayment = useMemo(() => {
    if (totalBill <= 0 || isSubmitting) return false;

    if (paymentMode === "cash") {
      return cashReceived >= totalBill;
    }

    if (paymentMode === "upi") {
      return true;
    }

    if (paymentMode === "split") {
      return splitTotalPaid >= totalBill && upiAmount > 0;
    }

    return false;
  }, [totalBill, isSubmitting, paymentMode, cashReceived, splitTotalPaid, upiAmount]);

  // Quick cash tender options (Exact, nearest round notes)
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

    return Array.from(options).sort((a, b) => a - b).slice(0, 4);
  }, [totalBill]);

  const handleModeChange = (mode: PaymentMethod) => {
    setPaymentMode(mode);
    setCashAmountInput("");
    setUpiAmountInput("");
    setValidationError("");
    setStep("input");
  };

  const handleCashChange = (value: string) => {
    setCashAmountInput(value);
    setValidationError("");

    if (paymentMode === "split") {
      const entered = Number(value) || 0;
      if (entered > 0 && entered < totalBill) {
        setUpiAmountInput((totalBill - entered).toFixed(2));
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
      }
    }
  };

  // Move to in-dialog confirmation step with Zod schema validation
  const handleProceedToConfirmation = () => {
    if (isSubmitting) return;

    const validation = checkoutPaymentSchema.safeParse({
      method: paymentMode,
      totalBill,
      cashReceived,
      upiAmount,
    });

    if (!validation.success) {
      const msg = validation.error.issues[0]?.message || "Invalid payment details.";
      setValidationError(msg);
      toast.error(msg);
      return;
    }

    setValidationError("");
    setStep("confirm");
  };

  // Step 2: Final Payment Execution
  const executeFinalPayment = () => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      let paymentDetails: PaymentDetails;

      if (paymentMode === "cash") {
        paymentDetails = {
          method: "cash",
          cashAmount: totalBill,
          cashReceived: cashReceived,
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
        // Split mode
        paymentDetails = {
          method: "split",
          cashAmount: Math.min(cashReceived, totalBill - upiAmount),
          cashReceived: cashReceived,
          changeReturned: splitChangeDue,
          upiAmount: upiAmount,
          totalPaid: totalBill,
        };
      }

      // 1. Notify parent with payment details
      onConfirmPayment(paymentDetails);

      // 2. Feedback toast
      if (paymentMode === "cash" && changeDue > 0) {
        toast.success(
          `Payment received! Return ₹${changeDue.toFixed(2)} change to customer.`,
          { duration: 5000 }
        );
      } else {
        toast.success(`Payment of ₹${totalBill.toFixed(2)} completed successfully!`);
      }

      // 3. Close the checkout dialog cleanly
      onOpenChange(false);
      setStep("input");
    } catch (err) {
      console.error("Payment confirmation failed:", err);
      toast.error("Failed to complete payment. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* Zero vertical scrolling: compact max height and clean padding */}
      <DialogContent className="max-h-[85vh] sm:max-w-[460px] p-5 overflow-hidden">
        {step === "input" ? (
          /* ================= VIEW 1: PAYMENT INPUT ================= */
          <div className="space-y-3.5">
            {/* Header: Title + Total Bill Amount in one compact row */}
            <DialogHeader className="p-0">
              <div className="flex items-center justify-between gap-3 border-b border-gray-100 pb-2.5">
                <div>
                  <DialogTitle className="text-base font-bold text-black flex items-center gap-1.5">
                    <Wallet size={18} className="text-[#FF7A00]" />
                    Process Payment
                  </DialogTitle>
                  <DialogDescription className="text-xs text-gray-500">
                    Choose mode and tender amount
                  </DialogDescription>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-gray-400 block leading-tight">
                    Total Bill
                  </span>
                  <span className="text-2xl font-black text-black tracking-tight leading-tight">
                    ₹{totalBill.toFixed(2)}
                  </span>
                </div>
              </div>
            </DialogHeader>

            {/* Payment Mode Selector: 3 compact tabs */}
            <div className="grid grid-cols-3 gap-1.5 p-1 bg-gray-100/80 rounded-xl">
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
                    onClick={() => handleModeChange(id as PaymentMethod)}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                      isSelected
                        ? "bg-white text-[#FF7A00] shadow-xs ring-1 ring-black/5"
                        : "text-gray-600 hover:text-black hover:bg-white/50"
                    }`}
                  >
                    <Icon size={14} />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* 1. CASH PAYMENT MODE */}
            {paymentMode === "cash" && (
              <div className="space-y-3">
                {/* Cash Received Input */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <label
                      htmlFor="cash-amount-input"
                      className="font-bold text-gray-900 flex items-center gap-1"
                    >
                      <Coins size={13} className="text-[#FF7A00]" />
                      <span>Cash Received from Customer</span>
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    <span className="text-gray-500 font-medium text-[11px]">
                      Bill: <strong>₹{totalBill.toFixed(2)}</strong>
                    </span>
                  </div>

                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-base font-bold text-gray-500">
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
                      className={`h-10 pl-7 pr-8 text-base font-extrabold text-black ${
                        validationError && (cashReceived <= 0 || isCashUnderpaid)
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-1 focus-visible:ring-red-500"
                          : "border-orange-300 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00]"
                      }`}
                    />
                    {cashAmountInput && (
                      <button
                        type="button"
                        onClick={() => setCashAmountInput("")}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                        title="Clear"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick Tender Pills (compact single row) */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[11px] font-semibold text-gray-500 mr-0.5">Quick:</span>
                  {quickTenderOptions.map((opt) => {
                    const isOptActive = cashReceived === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setCashAmountInput(opt.toFixed(2))}
                        className={`rounded-md px-2 py-1 text-xs font-bold transition-all ${
                          isOptActive
                            ? "bg-[#FF7A00] text-white shadow-xs"
                            : "border border-gray-200 bg-white text-gray-800 hover:border-orange-300 hover:bg-orange-50"
                        }`}
                      >
                        {opt === totalBill ? `Exact ₹${opt.toFixed(0)}` : `₹${opt.toFixed(0)}`}
                      </button>
                    );
                  })}
                </div>

                {/* Balance / Change Display Card */}
                {hasCashChange ? (
                  <div className="rounded-xl border-2 border-emerald-500 bg-emerald-50 p-2.5 shadow-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-emerald-950 font-bold text-xs uppercase tracking-wide">
                        <HandCoins size={15} className="text-emerald-700" />
                        <span>Balance to Return</span>
                      </div>
                      <span className="text-2xl font-black text-emerald-700">
                        ₹{changeDue.toFixed(2)}
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] font-semibold text-emerald-900 flex justify-between border-t border-emerald-200/60 pt-1">
                      <span>Collect: <strong>₹{cashReceived.toFixed(2)}</strong></span>
                      <span>Return: <strong className="text-emerald-800">₹{changeDue.toFixed(2)}</strong></span>
                    </div>
                  </div>
                ) : isCashExact ? (
                  <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-2.5 text-xs text-blue-950 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold">
                      <CheckCircle2 size={15} className="text-blue-600" />
                      <span>Exact Cash Received</span>
                    </div>
                    <span className="font-extrabold text-blue-700">₹0.00 Change</span>
                  </div>
                ) : isCashUnderpaid ? (
                  <div className="rounded-xl border border-rose-300 bg-rose-50/80 p-2.5 text-xs text-rose-950 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 font-bold text-rose-900">
                      <AlertCircle size={15} className="text-rose-600" />
                      <span>Remaining Due</span>
                    </div>
                    <span className="font-extrabold text-rose-600">₹{cashRemaining.toFixed(2)}</span>
                  </div>
                ) : (
                  <div className="rounded-lg border border-dashed border-gray-200 bg-gray-50/50 p-2 text-center text-xs text-gray-500">
                    Enter the cash received or tap a quick tender amount above.
                  </div>
                )}
              </div>
            )}

            {/* 2. UPI PAYMENT MODE */}
            {paymentMode === "upi" && (
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 font-bold text-blue-950">
                    <Smartphone size={16} className="text-blue-600" />
                    <span>UPI Transfer (GPay / PhonePe / Paytm)</span>
                  </div>
                  <Badge className="bg-blue-600 text-white font-bold text-xs">
                    ₹{totalBill.toFixed(2)}
                  </Badge>
                </div>
                <p className="text-gray-600 text-[11px]">
                  Customer will scan the counter QR code. Verify the payment receipt before confirming.
                </p>
              </div>
            )}

            {/* 3. SPLIT PAYMENT MODE */}
            {paymentMode === "split" && (
              <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50/60 p-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-bold text-gray-800 text-[11px] flex items-center gap-0.5">
                      <span>Cash (₹)</span>
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0.00"
                      value={cashAmountInput}
                      onChange={(e) => handleCashChange(e.target.value)}
                      className={`h-8 bg-white text-xs font-bold ${
                        validationError && cashReceived <= 0
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-1 focus-visible:ring-red-500"
                          : ""
                      }`}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-bold text-gray-800 text-[11px] flex items-center gap-0.5">
                      <span>UPI (₹)</span>
                      <span className="text-red-500 font-bold">*</span>
                    </label>
                    <Input
                      type="number"
                      min="0"
                      placeholder="0.00"
                      value={upiAmountInput}
                      onChange={(e) => handleUpiChange(e.target.value)}
                      className={`h-8 bg-white text-xs font-bold ${
                        validationError && upiAmount <= 0
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-1 focus-visible:ring-red-500"
                          : ""
                      }`}
                    />
                  </div>
                </div>

                <div className="flex justify-between items-center text-[11px] pt-1 border-t border-gray-200 font-bold">
                  <span className="text-gray-500">Total: ₹{splitTotalPaid.toFixed(2)} / ₹{totalBill.toFixed(2)}</span>
                  {splitRemaining > 0 ? (
                    <span className="text-rose-600">Due: ₹{splitRemaining.toFixed(2)}</span>
                  ) : (
                    <span className="text-emerald-700">Change: ₹{splitChangeDue.toFixed(2)}</span>
                  )}
                </div>
              </div>
            )}

            {/* Validation Error Banner */}
            {validationError && (
              <div className="flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 p-2 text-xs font-semibold text-red-700 animate-in fade-in-50">
                <AlertCircle size={14} className="shrink-0 text-red-600" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Step 1 Primary Action Button */}
            <div className="pt-1">
              <Button
                type="button"
                onClick={handleProceedToConfirmation}
                disabled={isSubmitting}
                className="w-full h-10 text-xs sm:text-sm font-bold text-white bg-[#FF7A00] hover:bg-[#E66E00] shadow-sm gap-1.5 transition-all active:scale-[0.99]"
              >
                {hasCashChange ? (
                  <>
                    <HandCoins size={16} />
                    <span>Confirm Payment & Return Balance (₹{changeDue.toFixed(2)})</span>
                    <ArrowRight size={14} className="ml-1" />
                  </>
                ) : isCashUnderpaid ? (
                  <>
                    <AlertCircle size={16} />
                    <span>Incomplete Cash (₹{cashRemaining.toFixed(2)} Due)</span>
                    <ArrowRight size={14} className="ml-1" />
                  </>
                ) : isCashEmpty && paymentMode === "cash" ? (
                  <>
                    <span>Enter Cash Received & Proceed</span>
                    <ArrowRight size={14} className="ml-1" />
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Confirm Payment · ₹{totalBill.toFixed(2)}</span>
                    <ArrowRight size={14} className="ml-1" />
                  </>
                )}
              </Button>
            </div>
          </div>
        ) : (
          /* ================= VIEW 2: COMFORTABLE PAYMENT CONFIRMATION ================= */
          <div className="space-y-3.5">
            <DialogHeader className="p-0">
              <div className="flex items-center gap-2.5 border-b border-gray-100 pb-2">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-orange-100 text-[#FF7A00]">
                  <HandCoins size={20} />
                </div>
                <div>
                  <DialogTitle className="text-base font-bold text-gray-900">
                    Payment Confirmation
                  </DialogTitle>
                  <DialogDescription className="text-xs text-gray-500">
                    Please verify payment details before completing the bill.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>

            {/* Calculations Breakdown Card */}
            <div className="rounded-xl border border-gray-200 bg-gray-50/90 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-gray-600 font-medium">Total Food Bill:</span>
                <span className="font-extrabold text-black text-sm">₹{totalBill.toFixed(2)}</span>
              </div>

              {paymentMode === "cash" && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 font-medium">Cash Received:</span>
                    <span className="font-extrabold text-black text-sm">₹{cashReceived.toFixed(2)}</span>
                  </div>

                  <div className="border-t border-gray-200 pt-2 flex items-center justify-between">
                    <span className="font-bold text-gray-900 text-xs uppercase tracking-wide">
                      Balance to Return:
                    </span>
                    <span className="text-2xl font-black text-emerald-700">
                      ₹{changeDue.toFixed(2)}
                    </span>
                  </div>
                </>
              )}

              {paymentMode === "upi" && (
                <div className="border-t border-gray-200 pt-2 flex items-center justify-between">
                  <span className="font-bold text-gray-900 text-xs">UPI Received:</span>
                  <span className="text-xl font-black text-blue-700">₹{totalBill.toFixed(2)}</span>
                </div>
              )}

              {paymentMode === "split" && (
                <>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 font-medium">Cash Received:</span>
                    <span className="font-bold text-black">₹{cashReceived.toFixed(2)}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-gray-600 font-medium">UPI Received:</span>
                    <span className="font-bold text-black">₹{upiAmount.toFixed(2)}</span>
                  </div>
                  {splitChangeDue > 0 && (
                    <div className="border-t border-gray-200 pt-2 flex items-center justify-between">
                      <span className="font-bold text-gray-900 text-xs">Balance to Return:</span>
                      <span className="text-2xl font-black text-emerald-700">
                        ₹{splitChangeDue.toFixed(2)}
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Instruction Banner */}
            <div className="rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-center text-xs font-bold text-emerald-950">
              {paymentMode === "cash" && changeDue > 0 ? (
                <>
                  Collect <strong>₹{cashReceived.toFixed(2)}</strong> and return{" "}
                  <span className="text-emerald-700 underline decoration-2">
                    ₹{changeDue.toFixed(2)}
                  </span>{" "}
                  change to customer.
                </>
              ) : paymentMode === "cash" ? (
                <>Collect exact cash of ₹{cashReceived.toFixed(2)} from customer.</>
              ) : paymentMode === "upi" ? (
                <>Verify ₹{totalBill.toFixed(2)} is received via UPI transfer.</>
              ) : (
                <>Split payment verified. Complete transaction.</>
              )}
            </div>

            {/* Step 2 Action Buttons: Back / Edit vs Confirm & Finish */}
            <div className="flex items-center gap-2 pt-1">
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep("input")}
                disabled={isSubmitting}
                className="flex-1 h-10 border-gray-300 text-gray-700 hover:bg-gray-100 font-semibold text-xs gap-1"
              >
                <ArrowLeft size={14} />
                <span>Back / Edit</span>
              </Button>

              <Button
                type="button"
                onClick={executeFinalPayment}
                disabled={isSubmitting}
                className="flex-1 h-10 bg-[#FF7A00] hover:bg-[#E66E00] text-white font-bold text-xs gap-1.5 shadow-sm"
              >
                {isSubmitting ? (
                  <span>Processing...</span>
                ) : (
                  <>
                    <CheckCircle2 size={16} />
                    <span>Confirm & Complete</span>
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
