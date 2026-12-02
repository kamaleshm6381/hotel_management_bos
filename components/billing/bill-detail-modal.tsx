"use client";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { CompletedBillRecord } from "@/features/billing/bill.types";
import {
  formatBillDateTime,
  formatINR,
  formatPaymentMethodDetailLabel,
} from "@/features/billing/bill-formatters";
import { StatusBadge } from "@/components/common/status-badge";
import {
  DataTableContainer,
  ErpTable,
  TableScrollWrapper,
} from "@/components/common/data-table";
import {
  ReceiptText,
  Calendar,
  CreditCard,
  Printer,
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
  const dateInfo = formatBillDateTime(bill.createdAt, bill.date);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[min(600px,86dvh)] w-[580px] max-w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(580px,calc(100vw-2rem))]">
        {/* Fixed Header */}
        <DialogHeader className="shrink-0 border-b border-slate-200 px-5 pt-4 pb-3.5 pr-12 dark:border-[#343A40]">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                <ReceiptText size={18} />
              </div>
              <div className="min-w-0">
                <DialogTitle
                  title={bill.billNumber}
                  className="truncate text-base font-bold text-slate-900 financial-value dark:text-white"
                >
                  {bill.billNumber}
                </DialogTitle>
                <DialogDescription className="truncate text-xs text-slate-500 dark:text-slate-400">
                  Invoice breakdown &amp; payment summary
                </DialogDescription>
              </div>
            </div>
            <StatusBadge status={bill.status} />
          </div>
        </DialogHeader>

        {/* Scrollable Content Section */}
        <div className="erp-scroll min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Metadata Grid */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 text-xs sm:grid-cols-2 dark:border-[#343A40] dark:bg-[#141619]">
            <div className="flex items-center gap-2.5">
              <Calendar
                size={15}
                className="shrink-0 text-[#A11D20] dark:text-red-400"
              />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Date &amp; Time
                </p>
                <p
                  title={dateInfo.rawLabel}
                  className="truncate font-semibold text-slate-900 financial-value dark:text-white"
                >
                  {dateInfo.dateLabel}
                  {dateInfo.timeLabel ? ` · ${dateInfo.timeLabel}` : ""}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <CreditCard
                size={15}
                className="shrink-0 text-[#A11D20] dark:text-red-400"
              />
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Payment Method
                </p>
                <p className="truncate font-semibold text-slate-900 dark:text-white">
                  {formatPaymentMethodDetailLabel(bill.paymentMethod)}
                </p>
              </div>
            </div>
          </div>

          {/* Cash Tender Breakdown */}
          {bill.paymentDetails && (bill.paymentDetails.cashReceived || 0) > 0 && (
            <div className="space-y-1.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/35">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                <Banknote size={14} />
                <span>Cash Payment Details</span>
              </div>
              <div className="flex justify-between text-slate-700 financial-value dark:text-slate-300">
                <span>Cash Tendered</span>
                <span className="font-bold text-slate-900 dark:text-white">
                  {formatINR(bill.paymentDetails.cashReceived || 0)}
                </span>
              </div>
              <div className="flex justify-between text-slate-700 financial-value dark:text-slate-300">
                <span>Change Returned</span>
                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                  {formatINR(bill.paymentDetails.changeReturned || 0)}
                </span>
              </div>
            </div>
          )}

          {/* Split Breakdown */}
          {bill.paymentDetails && bill.paymentMethod === "split" && (
            <div className="space-y-1.5 rounded-xl border border-red-200 bg-red-50/60 p-3 text-xs dark:border-red-900/50 dark:bg-red-950/30">
              <p className="text-[11px] font-bold text-[#A11D20] dark:text-red-300">
                Split Payment Breakdown
              </p>
              <div className="flex justify-between text-slate-700 financial-value dark:text-slate-300">
                <span>Cash Component</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatINR(bill.paymentDetails.cashAmount || 0)}
                </span>
              </div>
              <div className="flex justify-between text-slate-700 financial-value dark:text-slate-300">
                <span>UPI Component</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatINR(bill.paymentDetails.upiAmount || 0)}
                </span>
              </div>
            </div>
          )}

          {/* Ordered Items Table */}
          <div>
            <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ordered Items ({totalQuantity}{" "}
              {totalQuantity === 1 ? "item" : "items"})
            </h4>

            <DataTableContainer>
              <TableScrollWrapper>
                <ErpTable className="[&_th]:px-3.5 [&_th]:py-2.5 [&_td]:px-3.5 [&_td]:py-2.5">
                  <thead>
                    <tr>
                      <th>Item Name</th>
                      <th className="text-center">Qty</th>
                      <th className="text-right">Price</th>
                      <th className="text-right">Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bill.items.map((item, index) => (
                      <tr
                        key={`${item.id}-${index}`}
                        className="even:bg-slate-50/45 dark:even:bg-white/[0.015]"
                      >
                        <td className="font-semibold text-slate-900 dark:text-white">
                          {item.name}
                          {item.category && (
                            <span className="block text-[10.5px] font-normal text-slate-500 dark:text-slate-400">
                              {item.category}
                            </span>
                          )}
                        </td>
                        <td className="text-center font-bold text-slate-900 financial-value dark:text-white">
                          {item.quantity}
                        </td>
                        <td className="text-right text-slate-600 financial-value dark:text-slate-300">
                          {formatINR(item.price)}
                        </td>
                        <td className="text-right font-semibold text-slate-900 financial-value dark:text-white">
                          {formatINR(item.price * item.quantity)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </ErpTable>
              </TableScrollWrapper>
            </DataTableContainer>
          </div>

          <Separator className="bg-slate-200 dark:bg-[#343A40]" />

          {/* Summary Totals */}
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600 dark:text-slate-300">
              <span className="font-medium">Subtotal</span>
              <span className="font-semibold text-slate-900 financial-value dark:text-white">
                {formatINR(bill.subtotal)}
              </span>
            </div>

            {bill.tax > 0 && (
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span className="font-medium">
                  Tax {bill.taxRate ? `(${bill.taxRate}%)` : ""}
                </span>
                <span className="font-semibold text-slate-900 financial-value dark:text-white">
                  {formatINR(bill.tax)}
                </span>
              </div>
            )}

            <div className="flex items-baseline justify-between border-t border-slate-200 pt-2.5 text-sm dark:border-[#343A40]">
              <span className="font-bold text-slate-900 dark:text-white">
                Final Total
              </span>
              <span className="text-xl font-extrabold text-[#A11D20] financial-value dark:text-red-400">
                {formatINR(bill.total)}
              </span>
            </div>
          </div>
        </div>

        {/* Fixed Footer */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50/75 px-5 py-3 dark:border-[#343A40] dark:bg-[#191C20]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-9 px-4 text-xs font-semibold focus-visible:ring-[#A11D20]"
          >
            Close
          </Button>
          {onPrint && (
            <Button
              type="button"
              size="sm"
              onClick={() => onPrint(bill)}
              className="h-9 gap-1.5 bg-[#A11D20] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#7A1216] focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
            >
              <Printer size={14} />
              <span>Print Receipt</span>
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
