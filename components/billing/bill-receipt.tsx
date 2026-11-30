
"use client";

import { useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Printer, CheckCircle2 } from "lucide-react";

import type { PaymentDetails } from "./checkout-dialog";
import type { BillPaymentDetails } from "@/features/billing/bill.types";

export type CompletedBill = {
  billNumber: string;
  date: string;
  items: {
    id: number | string;
    name: string;
    price: number;
    quantity: number;
  }[];
  total: number;
  paymentMethod: PaymentDetails | BillPaymentDetails | string;
};

type BillReceiptProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bill: CompletedBill | null;
};

function money(amount: number) {
  return `₹${amount.toFixed(2)}`;
}

export function BillReceipt({
  open,
  onOpenChange,
  bill,
}: BillReceiptProps) {
  const printedBillRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || !bill) return;

    // Prevent duplicate printing of the same bill.
    if (printedBillRef.current === bill.billNumber) return;

    printedBillRef.current = bill.billNumber;

    const timer = window.setTimeout(() => {
      try {
        window.print();
      } catch (err) {
        console.warn("Auto print dialogue failed:", err);
      }
    }, 700);

    return () => window.clearTimeout(timer);
  }, [open, bill]);

  if (!bill) return null;

  const subtotal = bill.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  const paymentRows: { label: string; value: string }[] = [];

  if (typeof bill.paymentMethod === "string") {
    paymentRows.push({
      label: "Payment Method",
      value: bill.paymentMethod.toUpperCase(),
    });
  } else {
    const pm = bill.paymentMethod;
    const methodTitle =
      pm.method === "split"
        ? "SPLIT (CASH + UPI)"
        : (pm.method || "CASH").toUpperCase();

    paymentRows.push({
      label: "Payment Method",
      value: methodTitle,
    });

    if ((pm.cashAmount || 0) > 0 || pm.method === "cash") {
      if (pm.cashReceived !== undefined && pm.cashReceived > 0) {
        paymentRows.push({
          label: "Cash Received",
          value: money(pm.cashReceived),
        });
        paymentRows.push({
          label: "Change Returned",
          value: money(pm.changeReturned || 0),
        });
      } else {
        paymentRows.push({
          label: "Cash Settled",
          value: money(pm.cashAmount || bill.total),
        });
      }
    }

    if ((pm.upiAmount || 0) > 0) {
      paymentRows.push({
        label: "UPI Paid",
        value: money(pm.upiAmount || 0),
      });
    }

    if ((pm.cardAmount || 0) > 0) {
      paymentRows.push({
        label: "Card Paid",
        value: money(pm.cardAmount || 0),
      });
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md print:!fixed print:!left-0 print:!top-0 print:!block print:!h-auto print:!w-[76mm] print:!max-w-none print:!translate-x-0 print:!translate-y-0 print:!border-0 print:!p-0 print:!shadow-none">
        <div
          id="bill-receipt"
          className="receipt-print space-y-3 bg-white p-2 text-black print:!text-black"
        >
          <DialogHeader className="border-b border-dashed border-black pb-3 text-center space-y-1">
            <div className="flex items-center justify-center gap-1 font-black text-xl tracking-tight text-black print:!text-black">
              <span>EVERY</span>
              <span className="text-[#E6004C] print:!text-black">KADAI</span>
            </div>
            <DialogTitle className="text-center text-xs font-bold uppercase tracking-wider text-black print:!text-black">
              Retail & Billing Receipt
            </DialogTitle>
            <p className="text-[11px] font-medium text-gray-600 print:!text-black">
              Every Shop. One Smart Platform.
            </p>
          </DialogHeader>

          <div className="space-y-1 text-xs text-black">
            <div className="flex justify-between gap-2">
              <span className="font-medium">Bill No.</span>
              <span className="font-bold">{bill.billNumber}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="font-medium">Date</span>
              <span className="text-right font-medium">{bill.date}</span>
            </div>
          </div>

          <div className="border-y border-dashed border-black py-2">
            <div className="mb-2 grid grid-cols-[1.5fr_auto_auto_auto] gap-2 text-xs font-bold text-black border-b border-black/30 pb-1">
              <span>Item</span>
              <span className="text-right">Price</span>
              <span className="text-center">Qty</span>
              <span className="text-right">Amount</span>
            </div>

            {bill.items.map((item, index) => (
              <div
                key={`${item.id}-${index}`}
                className="mb-1.5 grid grid-cols-[1.5fr_auto_auto_auto] gap-2 text-xs text-black"
              >
                <span className="break-words font-medium">{item.name}</span>
                <span className="text-right">{money(item.price)}</span>
                <span className="text-center font-medium">{item.quantity}</span>
                <span className="text-right font-bold">
                  {money(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1 text-xs text-black">
            <div className="flex justify-between gap-2">
              <span className="font-medium">Subtotal</span>
              <span className="font-bold">{money(subtotal)}</span>
            </div>
            <div className="flex justify-between gap-2 border-t border-black pt-2 text-base font-extrabold text-black">
              <span>Total</span>
              <span>{money(bill.total)}</span>
            </div>
          </div>

          <div className="space-y-1 border-t border-dashed border-black pt-2 text-xs text-black">
            <p className="font-bold">Payment Details</p>

            {paymentRows.length > 0 ? (
              paymentRows.map((row) => (
                <div
                  key={row.label}
                  className="flex justify-between gap-2"
                >
                  <span className="font-medium">{row.label}</span>
                  <span className="font-bold">{row.value}</span>
                </div>
              ))
            ) : (
              <p>Payment details not available</p>
            )}
          </div>

          <div className="border-t border-dashed border-black pt-3 text-center text-xs text-black">
            <p className="font-bold">Thank you! Visit again.</p>
          </div>

          {/* Action buttons (hidden when printing) */}
          <div className="mt-4 flex items-center gap-2 border-t border-gray-200 pt-3 print:hidden">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="flex-1 h-9 text-xs font-bold border-gray-300 text-gray-700 hover:bg-gray-100"
            >
              Done / New Bill
            </Button>
            <Button
              type="button"
              onClick={() => {
                try {
                  window.print();
                } catch (e) {
                  console.warn(e);
                }
              }}
              className="flex-1 h-9 text-xs font-bold bg-[#FF7A00] hover:bg-[#E66E00] text-white gap-1.5"
            >
              <Printer size={14} />
              <span>Print Receipt</span>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

