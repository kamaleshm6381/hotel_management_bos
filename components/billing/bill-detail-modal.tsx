"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { CompletedBillRecord } from "@/features/billing/bill.types";
import {
  ReceiptText,
  Calendar,
  CreditCard,
  Printer,
  CheckCircle2,
  Clock,
  XCircle,
  Banknote,
} from "lucide-react";

type BillDetailModalProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bill: CompletedBillRecord | null;
  onPrint?: (bill: CompletedBillRecord) => void;
};

export function BillDetailModal({
  open,
  onOpenChange,
  bill,
  onPrint,
}: BillDetailModalProps) {
  if (!bill) return null;

  const totalQuantity = bill.items.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Paid":
        return (
          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800 flex items-center gap-1 font-semibold">
            <CheckCircle2 size={12} className="text-emerald-600 dark:text-emerald-400" />
            Paid
          </Badge>
        );
      case "Pending":
        return (
          <Badge className="bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800 flex items-center gap-1 font-semibold">
            <Clock size={12} className="text-amber-600 dark:text-amber-400" />
            Pending
          </Badge>
        );
      case "Cancelled":
        return (
          <Badge className="bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-400 dark:border-rose-800 flex items-center gap-1 font-semibold">
            <XCircle size={12} className="text-rose-600 dark:text-rose-400" />
            Cancelled
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="border-slate-200 text-slate-700 dark:border-zinc-700 dark:text-zinc-300">
            {status}
          </Badge>
        );
    }
  };

  const formatPaymentMethod = (method: string) => {
    switch (method.toLowerCase()) {
      case "cash":
        return "Cash";
      case "upi":
        return "UPI";
      case "card":
        return "Card";
      case "split":
        return "Cash + UPI (Split)";
      default:
        return method.toUpperCase();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg border-slate-200/80 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <DialogHeader className="border-b border-slate-100 dark:border-zinc-800 pb-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="rounded-lg bg-orange-50 p-2 text-[#FF7A00] dark:bg-orange-950/60 dark:text-orange-400">
                <ReceiptText size={20} />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
                  {bill.billNumber}
                </DialogTitle>
                <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400">
                  Detailed breakdown of transaction & invoice
                </DialogDescription>
              </div>
            </div>
            {getStatusBadge(bill.status)}
          </div>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {/* Metadata Section */}
          <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 text-xs dark:border-zinc-800 dark:bg-zinc-850/60">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <Calendar size={15} className="text-[#FF7A00] shrink-0" />
              <div>
                <p className="text-[10px] uppercase font-semibold text-slate-500 dark:text-zinc-400">
                  Date & Time
                </p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {bill.date}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <CreditCard size={15} className="text-[#FF7A00] shrink-0" />
              <div>
                <p className="text-[10px] uppercase font-semibold text-slate-500 dark:text-zinc-400">
                  Payment Method
                </p>
                <p className="font-semibold text-slate-900 dark:text-white">
                  {formatPaymentMethod(bill.paymentMethod)}
                </p>
              </div>
            </div>
          </div>

          {/* Cash Payment Details if Cash received */}
          {bill.paymentDetails && (bill.paymentDetails.cashReceived || 0) > 0 && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs space-y-1.5 dark:border-emerald-800 dark:bg-emerald-950/30">
              <div className="flex items-center gap-1.5 font-bold text-emerald-950 dark:text-emerald-300 text-[11px]">
                <Banknote size={14} className="text-emerald-600 dark:text-emerald-400" />
                Cash Payment Details:
              </div>
              <div className="flex justify-between text-slate-700 dark:text-zinc-300">
                <span>Cash Tendered:</span>
                <span className="font-bold text-slate-950 dark:text-white">
                  ₹{(bill.paymentDetails.cashReceived || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-700 dark:text-zinc-300">
                <span>Change Returned:</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  ₹{(bill.paymentDetails.changeReturned || 0).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Payment Breakdown if Split */}
          {bill.paymentDetails && bill.paymentMethod === "split" && (
            <div className="rounded-lg border border-orange-200 bg-orange-50/70 p-3 text-xs space-y-1.5 dark:border-orange-900/60 dark:bg-orange-950/30">
              <p className="font-bold text-orange-950 dark:text-orange-300 text-[11px]">
                Split Payment Breakdown:
              </p>
              <div className="flex justify-between text-slate-700 dark:text-zinc-300">
                <span>Cash Component:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  ₹{(bill.paymentDetails.cashAmount || 0).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-slate-700 dark:text-zinc-300">
                <span>UPI Component:</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  ₹{(bill.paymentDetails.upiAmount || 0).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          {/* Items List */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                Ordered Items ({totalQuantity} {totalQuantity === 1 ? "item" : "items"})
              </h4>
            </div>

            <div className="rounded-xl border border-slate-200/80 overflow-hidden dark:border-zinc-800">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 border-b border-slate-200/80 text-slate-700 font-semibold dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200">
                  <tr>
                    <th className="py-2.5 px-3">Item Name</th>
                    <th className="py-2.5 px-2 text-center">Qty</th>
                    <th className="py-2.5 px-2 text-right">Price</th>
                    <th className="py-2.5 px-3 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-800 dark:divide-zinc-800 dark:text-zinc-200">
                  {bill.items.map((item, index) => (
                    <tr
                      key={`${item.id}-${index}`}
                      className="hover:bg-slate-50/50 dark:hover:bg-zinc-850/50"
                    >
                      <td className="py-2.5 px-3 font-semibold text-slate-900 dark:text-white">
                        {item.name}
                        {item.category && (
                          <span className="block text-[10px] font-normal text-slate-500 dark:text-zinc-400">
                            {item.category}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-2 text-center font-bold text-slate-900 dark:text-white">
                        {item.quantity}
                      </td>
                      <td className="py-2.5 px-2 text-right font-medium text-slate-700 dark:text-zinc-300">
                        ₹{item.price.toFixed(2)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-extrabold text-slate-900 dark:text-white">
                        ₹{(item.price * item.quantity).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Separator className="bg-slate-200 dark:bg-zinc-800" />

          {/* Calculation Summary */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-700 dark:text-zinc-300">
              <span className="font-medium">Subtotal</span>
              <span className="font-bold text-slate-900 dark:text-white">
                ₹{bill.subtotal.toFixed(2)}
              </span>
            </div>

            {bill.tax > 0 && (
              <div className="flex justify-between text-slate-700 dark:text-zinc-300">
                <span className="font-medium">
                  Tax {bill.taxRate ? `(${bill.taxRate}%)` : ""}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">
                  ₹{bill.tax.toFixed(2)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-baseline pt-2 border-t border-slate-200 text-sm dark:border-zinc-800">
              <span className="font-bold text-slate-900 dark:text-white">Final Total</span>
              <span className="text-xl font-extrabold text-[#FF7A00]">
                ₹{bill.total.toFixed(2)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3 dark:border-zinc-800">
          {onPrint && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onPrint(bill)}
              className="border-slate-200 bg-white text-[#FF7A00] hover:border-orange-300 hover:bg-orange-50 hover:text-[#E66E00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-orange-400 dark:hover:bg-zinc-700"
            >
              <Printer size={14} className="mr-1.5" />
              Print Receipt
            </Button>
          )}
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
