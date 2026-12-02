"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Printer, ReceiptText } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { BRAND_LOGO_SRC } from "@/components/brand/everykadai-logo";
import {
  ShortcutHint,
  useModifierKeyLabel,
} from "@/components/billing/pos-shortcuts-help";
import type { PaymentDetails } from "./checkout-dialog";
import type { BillPaymentDetails } from "@/features/billing/bill.types";
import { cn } from "@/lib/utils";

export type ReceiptPaperFormat = "80mm" | "a4";

export type CompletedBill = {
  billNumber: string;
  date: string;
  items: {
    id: number | string;
    name: string;
    price: number;
    quantity: number;
  }[];
  subtotal?: number;
  tax?: number;
  taxRate?: number;
  discount?: number;
  total: number;
  paymentMethod: PaymentDetails | BillPaymentDetails | string;
  shopName?: string;
  shopAddress?: string;
  shopContact?: string;
  shopGstin?: string;
};

type BillReceiptProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  bill: CompletedBill | null;
  doneLabel?: string;
};

const PAPER_FORMAT_STORAGE_KEY = "hotel-billing-receipt-format";
const PAGE_STYLE_ELEMENT_ID = "everykadai-receipt-page-style";
const PX_PER_MM = 3.7795275591;
const emptySubscribe = () => () => {};

function money(amount: number): string {
  return `₹${amount.toFixed(2)}`;
}

/** Shared LocalStorage-backed 80mm / A4 format selector hook. */
export function useReceiptPaperFormat() {
  const [paperFormat, setPaperFormat] = useState<ReceiptPaperFormat>(() => {
    if (typeof window === "undefined") return "80mm";
    try {
      const saved = localStorage.getItem(PAPER_FORMAT_STORAGE_KEY);
      return saved === "a4" ? "a4" : "80mm";
    } catch {
      return "80mm";
    }
  });

  const handleFormatChange = (next: ReceiptPaperFormat) => {
    setPaperFormat(next);
    try {
      localStorage.setItem(PAPER_FORMAT_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  return [paperFormat, handleFormatChange] as const;
}

/**
 * Updates the dynamic @page rule for either 80mm continuous thermal height
 * or standard A4 portrait dimensions.
 */
function syncReceiptPageStyle(format: ReceiptPaperFormat): void {
  if (typeof document === "undefined") return;

  let styleEl = document.getElementById(
    PAGE_STYLE_ELEMENT_ID
  ) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement("style");
    styleEl.id = PAGE_STYLE_ELEMENT_ID;
    document.head.appendChild(styleEl);
  }

  if (format === "a4") {
    styleEl.textContent = `@media print { @page { size: A4 portrait; margin: 12mm 14mm; } }`;
    return;
  }

  const sheet = document.querySelector(
    "#receipt-print-root .receipt-print-thermal"
  ) as HTMLElement | null;
  const pxHeight =
    sheet?.getBoundingClientRect().height || sheet?.scrollHeight || 0;
  const contentMm =
    pxHeight > 0
      ? Math.max(85, Math.ceil(pxHeight / PX_PER_MM) + 6)
      : 145;

  styleEl.textContent = `@media print { @page { size: 80mm ${contentMm}mm; margin: 2mm 2.5mm; } }`;
}

/** Triggers native browser print with isolated receipt CSS and synced paper size. */
export function triggerReceiptPrint(format: ReceiptPaperFormat = "80mm"): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  try {
    document.documentElement.setAttribute("data-receipt-printing", "true");
    syncReceiptPageStyle(format);
    window.print();
  } catch (err) {
    console.warn("Print dialogue failed:", err);
  }
}

function buildPaymentRows(
  bill: CompletedBill
): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];

  if (typeof bill.paymentMethod === "string") {
    rows.push({
      label: "Payment Method",
      value: bill.paymentMethod.toUpperCase(),
    });
    return rows;
  }

  const pm = bill.paymentMethod;
  const methodTitle =
    pm.method === "split"
      ? "SPLIT (CASH + UPI)"
      : (pm.method || "CASH").toUpperCase();

  rows.push({
    label: "Payment Method",
    value: methodTitle,
  });

  if ((pm.cashAmount || 0) > 0 || pm.method === "cash") {
    if (pm.cashReceived !== undefined && pm.cashReceived > 0) {
      rows.push({
        label: "Cash Received",
        value: money(pm.cashReceived),
      });
      if ((pm.cashAmount || 0) > 0 && pm.method === "split") {
        rows.push({
          label: "Cash Applied",
          value: money(pm.cashAmount || 0),
        });
      }
      rows.push({
        label: "Change Returned",
        value: money(pm.changeReturned || 0),
      });
    } else {
      rows.push({
        label: "Cash Settled",
        value: money(pm.cashAmount || bill.total),
      });
    }
  }

  if ((pm.upiAmount || 0) > 0) {
    rows.push({
      label: "UPI Paid",
      value: money(pm.upiAmount || 0),
    });
  }

  if ((pm.cardAmount || 0) > 0) {
    rows.push({
      label: "Card Paid",
      value: money(pm.cardAmount || 0),
    });
  }

  return rows;
}

type ReceiptDocumentProps = {
  bill: CompletedBill;
  format: ReceiptPaperFormat;
  variant: "preview" | "print";
  compactPreview?: boolean;
};

/**
 * Formatted 80mm thermal roll or A4 invoice document shared by inline billing preview,
 * History modal preview, and the dedicated `#receipt-print-root` print portal.
 */
export function ReceiptDocument({
  bill,
  format,
  variant,
  compactPreview = false,
}: ReceiptDocumentProps) {
  const isPrint = variant === "print";
  const isA4 = format === "a4";

  const computedSubtotal = bill.items.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );
  const subtotal =
    bill.subtotal !== undefined ? bill.subtotal : computedSubtotal;
  const discountAmount = Math.max(0, bill.discount || 0);
  const taxAmount =
    bill.tax !== undefined
      ? bill.tax
      : Math.max(
          0,
          Math.round((bill.total - subtotal + discountAmount) * 100) / 100
        );
  const totalQuantity = bill.items.reduce((sum, item) => sum + item.quantity, 0);
  const paymentRows = buildPaymentRows(bill);

  if (isA4) {
    const showTwoColumnSections = isPrint || !compactPreview;

    return (
      <div
        className={cn(
          "mx-auto bg-white text-slate-900 font-sans",
          isPrint
            ? "receipt-print-sheet receipt-print-a4 text-black"
            : cn(
                "w-full rounded-lg border border-slate-200 shadow-xs",
                compactPreview ? "max-w-full p-4 text-xs" : "max-w-[680px] p-6 text-[13px]"
              )
        )}
      >
        {/* A4 Invoice Header */}
        <header
          className={cn(
            "receipt-print-avoid-break border-b-2 pb-3.5",
            isPrint ? "border-black" : "border-slate-900",
            showTwoColumnSections
              ? "flex items-start justify-between gap-4"
              : "space-y-2.5"
          )}
        >
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BRAND_LOGO_SRC}
              alt="EveryKadai Logo"
              className={cn(
                "shrink-0 rounded border bg-white object-contain p-0.5",
                isPrint
                  ? "h-12 w-12 border-black grayscale contrast-125"
                  : compactPreview
                  ? "h-9 w-9 border-slate-200"
                  : "h-12 w-12 border-slate-200"
              )}
            />
            <div>
              <div
                className={cn(
                  "font-black tracking-tight text-slate-900",
                  compactPreview && !isPrint ? "text-base" : "text-2xl",
                  isPrint && "text-black"
                )}
              >
                {bill.shopName ? (
                  <span>{bill.shopName}</span>
                ) : (
                  <>
                    <span>EVERY</span>
                    <span className={isPrint ? "text-black" : "text-[#991B1B]"}>
                      KADAI
                    </span>
                  </>
                )}
              </div>
              <p
                className={cn(
                  "text-[11px] font-bold uppercase tracking-wider text-slate-800",
                  isPrint && "text-black"
                )}
              >
                Restaurant &amp; Billing Invoice
              </p>
              <p
                className={cn(
                  "text-[11px] text-slate-500",
                  isPrint && "text-black"
                )}
              >
                Every Shop. One Smart Platform.
              </p>
              {bill.shopAddress && (
                <p
                  className={cn(
                    "mt-0.5 text-[11px] text-slate-600",
                    isPrint && "text-black"
                  )}
                >
                  {bill.shopAddress}
                </p>
              )}
              {bill.shopContact && (
                <p
                  className={cn(
                    "text-[11px] text-slate-600",
                    isPrint && "text-black"
                  )}
                >
                  {bill.shopContact}
                </p>
              )}
              {bill.shopGstin && (
                <p
                  className={cn(
                    "text-[11px] font-semibold text-slate-700",
                    isPrint && "text-black"
                  )}
                >
                  GSTIN: {bill.shopGstin}
                </p>
              )}
            </div>
          </div>

          <div
            className={cn(
              "shrink-0 financial-value",
              showTwoColumnSections ? "text-right" : "flex items-center justify-between border-t border-slate-200 pt-2"
            )}
          >
            <span
              className={cn(
                "inline-block rounded border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wider",
                isPrint
                  ? "border-black text-black"
                  : "border-red-200 bg-red-50 text-[#991B1B]"
              )}
            >
              Tax Invoice
            </span>
            <div className={showTwoColumnSections ? "mt-1.5 space-y-0.5" : "text-right"}>
              <p className="text-xs font-bold">{bill.billNumber}</p>
              <p
                className={cn(
                  "text-[11px] text-slate-600",
                  isPrint && "text-black"
                )}
              >
                {bill.date}
              </p>
            </div>
          </div>
        </header>

        {/* A4 Invoice Summary Band */}
        <div
          className={cn(
            "receipt-print-avoid-break my-3 grid gap-2 rounded border px-3 py-2 text-[11.5px]",
            showTwoColumnSections ? "grid-cols-3" : "grid-cols-2",
            isPrint ? "border-black bg-slate-50" : "border-slate-200 bg-slate-50/80"
          )}
        >
          <div>
            <span className={cn("block text-[10px] font-semibold uppercase tracking-wide text-slate-500", isPrint && "text-black")}>
              Invoice No.
            </span>
            <span className="font-bold financial-value">{bill.billNumber}</span>
          </div>
          <div>
            <span className={cn("block text-[10px] font-semibold uppercase tracking-wide text-slate-500", isPrint && "text-black")}>
              Billing Date &amp; Time
            </span>
            <span className="font-semibold financial-value">{bill.date}</span>
          </div>
          <div className={showTwoColumnSections ? "text-right" : "col-span-2 flex items-center justify-between border-t border-slate-200 pt-1"}>
            <span className={cn("block text-[10px] font-semibold uppercase tracking-wide text-slate-500", isPrint && "text-black")}>
              Total Quantity
            </span>
            <span className="font-bold financial-value">
              {totalQuantity} {totalQuantity === 1 ? "item" : "items"}
            </span>
          </div>
        </div>

        {/* A4 Full-Width Invoice Item Table */}
        <div
          className={cn(
            "overflow-hidden rounded border",
            isPrint ? "border-black" : "border-slate-300"
          )}
        >
          <table className="w-full table-fixed border-collapse">
            <colgroup>
              <col className="w-[7%]" />
              <col className="w-[45%]" />
              <col className="w-[11%]" />
              <col className="w-[17%]" />
              <col className="w-[20%]" />
            </colgroup>
            <thead>
              <tr
                className={cn(
                  "border-b text-[11px] font-bold uppercase tracking-wider",
                  isPrint
                    ? "border-black bg-slate-100 text-black"
                    : "border-slate-300 bg-[#1C2024] text-white"
                )}
              >
                <th className="px-2 py-2 text-center">#</th>
                <th className="px-2.5 py-2 text-left">Item Description</th>
                <th className="px-2 py-2 text-center">Qty</th>
                <th className="px-2.5 py-2 text-right">Rate</th>
                <th className="px-2.5 py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {bill.items.map((item, index) => (
                <tr
                  key={`${item.id}-${index}`}
                  className={cn(
                    "receipt-print-avoid-break border-b last:border-b-0",
                    isPrint ? "border-slate-300" : "border-slate-200"
                  )}
                >
                  <td className="px-2 py-2 text-center text-slate-500 financial-value">
                    {index + 1}
                  </td>
                  <td className="break-words px-2.5 py-2 font-semibold">
                    {item.name}
                  </td>
                  <td className="px-2 py-2 text-center font-medium financial-value">
                    {item.quantity}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right financial-value">
                    {money(item.price)}
                  </td>
                  <td className="whitespace-nowrap px-2.5 py-2 text-right font-bold financial-value">
                    {money(item.price * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* A4 Balanced Payment Details & Amount Summary Grid */}
        <div
          className={cn(
            "receipt-print-avoid-break mt-4",
            showTwoColumnSections
              ? "grid grid-cols-12 items-start gap-4"
              : "space-y-3"
          )}
        >
          {/* Left: Payment Details */}
          <div
            className={cn(
              "rounded border p-3",
              showTwoColumnSections ? "col-span-7" : "",
              isPrint ? "border-black" : "border-slate-300"
            )}
          >
            <p className="mb-1.5 border-b border-slate-200 pb-1 text-[10.5px] font-bold uppercase tracking-wider">
              Payment Details
            </p>
            <div className="space-y-1 text-[12px]">
              {paymentRows.length > 0 ? (
                paymentRows.map((row) => (
                  <div key={row.label} className="flex justify-between gap-3">
                    <span className={cn("text-slate-600", isPrint && "text-black")}>
                      {row.label}
                    </span>
                    <span className="font-bold financial-value">{row.value}</span>
                  </div>
                ))
              ) : (
                <p className="text-slate-500">Payment details not available</p>
              )}
            </div>
          </div>

          {/* Right: Totals Box */}
          <div
            className={cn(
              "rounded border p-3",
              showTwoColumnSections ? "col-span-5" : "",
              isPrint ? "border-black bg-slate-50" : "border-slate-300 bg-slate-50/75"
            )}
          >
            <div className="space-y-1.5 text-[12px]">
              <div className="flex justify-between gap-3">
                <span className={cn("text-slate-600", isPrint && "text-black")}>
                  Subtotal
                </span>
                <span className="font-semibold financial-value">
                  {money(subtotal)}
                </span>
              </div>

              {discountAmount > 0 && (
                <div className="flex justify-between gap-3">
                  <span className={cn("text-slate-600", isPrint && "text-black")}>
                    Discount
                  </span>
                  <span className="font-semibold financial-value">
                    -{money(discountAmount)}
                  </span>
                </div>
              )}

              {taxAmount > 0 && (
                <div className="flex justify-between gap-3">
                  <span className={cn("text-slate-600", isPrint && "text-black")}>
                    GST / Tax{bill.taxRate ? ` (${bill.taxRate}%)` : ""}
                  </span>
                  <span className="font-semibold financial-value">
                    {money(taxAmount)}
                  </span>
                </div>
              )}

              <div
                className={cn(
                  "flex items-baseline justify-between gap-3 border-t-2 pt-2 font-extrabold",
                  isPrint ? "border-black" : "border-slate-900"
                )}
              >
                <span className="text-xs uppercase tracking-wide">
                  Grand Total
                </span>
                <span
                  className={cn(
                    "text-lg financial-value",
                    !isPrint && "text-[#991B1B]"
                  )}
                >
                  {money(bill.total)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* A4 Footer */}
        <footer
          className={cn(
            "receipt-print-avoid-break mt-5 border-t pt-3 text-center text-[11.5px]",
            isPrint ? "border-black" : "border-slate-200"
          )}
        >
          <p className="font-bold">Thank you for dining with us! Visit again.</p>
          <p
            className={cn(
              "mt-0.5 text-[10.5px] text-slate-500",
              isPrint && "text-black"
            )}
          >
            Powered by EveryKadai Restaurant POS
          </p>
        </footer>
      </div>
    );
  }

  /* ================= 80mm THERMAL RECEIPT LAYOUT ================= */
  return (
    <div
      className={cn(
        "mx-auto bg-white font-mono text-slate-900",
        isPrint
          ? "receipt-print-sheet receipt-print-thermal text-black"
          : cn(
              "w-full rounded-lg border border-slate-200 leading-snug shadow-xs",
              compactPreview
                ? "max-w-[300px] p-3 text-[11.5px]"
                : "max-w-[310px] p-3.5 text-[12px]"
            )
      )}
    >
      {/* Thermal Shop Header */}
      <header
        className={cn(
          "receipt-print-avoid-break border-b border-dashed pb-2 text-center",
          isPrint ? "border-black" : "border-slate-800"
        )}
      >
        <div className="flex flex-col items-center justify-center gap-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_LOGO_SRC}
            alt="EveryKadai Logo"
            className={cn(
              "h-9 w-9 rounded border bg-white object-contain p-0.5",
              isPrint ? "border-black grayscale contrast-125" : "border-slate-200"
            )}
          />
          <div
            className={cn(
              "text-lg font-black tracking-tight leading-tight text-slate-900",
              isPrint && "text-black"
            )}
          >
            {bill.shopName ? (
              <span>{bill.shopName}</span>
            ) : (
              <>
                <span>EVERY</span>
                <span className={isPrint ? "text-black" : "text-[#991B1B]"}>
                  KADAI
                </span>
              </>
            )}
          </div>
          <p
            className={cn(
              "text-[11px] font-bold uppercase tracking-wider text-slate-800",
              isPrint && "text-black"
            )}
          >
            Restaurant &amp; Billing Receipt
          </p>
          <p
            className={cn(
              "text-[10.5px] text-slate-500",
              isPrint && "text-black"
            )}
          >
            Every Shop. One Smart Platform.
          </p>
          {bill.shopAddress && (
            <p className={cn("text-[10.5px] text-slate-600", isPrint && "text-black")}>
              {bill.shopAddress}
            </p>
          )}
          {bill.shopContact && (
            <p className={cn("text-[10.5px] text-slate-600", isPrint && "text-black")}>
              {bill.shopContact}
            </p>
          )}
          {bill.shopGstin && (
            <p
              className={cn(
                "text-[10.5px] font-semibold text-slate-700",
                isPrint && "text-black"
              )}
            >
              GSTIN: {bill.shopGstin}
            </p>
          )}
        </div>
      </header>

      {/* Thermal Invoice Metadata */}
      <div
        className={cn(
          "receipt-print-avoid-break space-y-0.5 border-b border-dashed py-1.5 text-[11.5px]",
          isPrint ? "border-black" : "border-slate-800"
        )}
      >
        <div className="flex justify-between gap-2">
          <span className={cn("text-slate-600", isPrint && "text-black")}>
            Bill No:
          </span>
          <span className="font-bold financial-value">{bill.billNumber}</span>
        </div>
        <div className="flex justify-between gap-2">
          <span className={cn("text-slate-600", isPrint && "text-black")}>
            Date:
          </span>
          <span className="text-right font-medium financial-value">
            {bill.date}
          </span>
        </div>
        <div className="flex justify-between gap-2">
          <span className={cn("text-slate-600", isPrint && "text-black")}>
            Items:
          </span>
          <span className="font-medium financial-value">
            {totalQuantity} {totalQuantity === 1 ? "qty" : "qtys"}
          </span>
        </div>
      </div>

      {/* Thermal Aligned Item Table */}
      <div
        className={cn(
          "border-b border-dashed py-1.5",
          isPrint ? "border-black" : "border-slate-800"
        )}
      >
        <table className="w-full table-fixed border-collapse text-[11.5px]">
          <colgroup>
            <col className="w-[42%]" />
            <col className="w-[12%]" />
            <col className="w-[21%]" />
            <col className="w-[25%]" />
          </colgroup>
          <thead>
            <tr
              className={cn(
                "border-b font-bold uppercase text-[10.5px]",
                isPrint ? "border-black" : "border-slate-500"
              )}
            >
              <th className="py-1 pr-1 text-left">Item</th>
              <th className="px-0.5 py-1 text-center">Qty</th>
              <th className="px-0.5 py-1 text-right">Rate</th>
              <th className="py-1 pl-1 text-right">Amt</th>
            </tr>
          </thead>
          <tbody>
            {bill.items.map((item, index) => (
              <tr
                key={`${item.id}-${index}`}
                className="receipt-print-avoid-break align-top"
              >
                <td className="break-words py-1 pr-1 font-medium">
                  {item.name}
                </td>
                <td className="px-0.5 py-1 text-center font-medium financial-value">
                  {item.quantity}
                </td>
                <td className="whitespace-nowrap px-0.5 py-1 text-right financial-value">
                  {money(item.price)}
                </td>
                <td className="whitespace-nowrap py-1 pl-1 text-right font-bold financial-value">
                  {money(item.price * item.quantity)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Thermal Totals */}
      <div className="receipt-print-avoid-break space-y-1 py-1.5 text-[11.5px]">
        <div className="flex justify-between gap-2">
          <span className={cn("text-slate-600", isPrint && "text-black")}>
            Subtotal
          </span>
          <span className="font-semibold financial-value">
            {money(subtotal)}
          </span>
        </div>

        {discountAmount > 0 && (
          <div className="flex justify-between gap-2">
            <span className={cn("text-slate-600", isPrint && "text-black")}>
              Discount
            </span>
            <span className="font-semibold financial-value">
              -{money(discountAmount)}
            </span>
          </div>
        )}

        {taxAmount > 0 && (
          <div className="flex justify-between gap-2">
            <span className={cn("text-slate-600", isPrint && "text-black")}>
              GST / Tax{bill.taxRate ? ` (${bill.taxRate}%)` : ""}
            </span>
            <span className="font-semibold financial-value">
              {money(taxAmount)}
            </span>
          </div>
        )}

        <div
          className={cn(
            "flex items-baseline justify-between gap-2 border-t pt-1.5 text-[14px] font-extrabold",
            isPrint ? "border-black" : "border-slate-900"
          )}
        >
          <span>GRAND TOTAL</span>
          <span
            className={cn(
              "text-[15px] financial-value",
              !isPrint && "text-[#991B1B]"
            )}
          >
            {money(bill.total)}
          </span>
        </div>
      </div>

      {/* Thermal Payment Breakdown */}
      <div
        className={cn(
          "receipt-print-avoid-break space-y-0.5 border-t border-dashed pt-1.5 text-[11.5px]",
          isPrint ? "border-black" : "border-slate-800"
        )}
      >
        <p className="text-[10.5px] font-bold uppercase tracking-wide">
          Payment Details
        </p>
        {paymentRows.length > 0 ? (
          paymentRows.map((row) => (
            <div key={row.label} className="flex justify-between gap-2">
              <span className={cn("text-slate-600", isPrint && "text-black")}>
                {row.label}
              </span>
              <span className="font-bold financial-value">{row.value}</span>
            </div>
          ))
        ) : (
          <p className="text-slate-500">Payment details not available</p>
        )}
      </div>

      {/* Thermal Footer */}
      <footer
        className={cn(
          "receipt-print-avoid-break mt-2 border-t border-dashed pt-1.5 text-center text-[11px]",
          isPrint ? "border-black" : "border-slate-800"
        )}
      >
        <p className="font-bold">Thank you! Visit again.</p>
        <p className={cn("mt-0.5 text-[10px] text-slate-500", isPrint && "text-black")}>
          Powered by EveryKadai POS
        </p>
      </footer>
    </div>
  );
}

/** Dedicated print-only portal isolating receipt output and syncing exact @page size. */
export function ReceiptPrintPortal({
  active,
  bill,
  format,
}: {
  active: boolean;
  bill: CompletedBill | null;
  format: ReceiptPaperFormat;
}) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    if (typeof document === "undefined" || !active || !bill) return;

    const rootEl = document.documentElement;
    rootEl.setAttribute("data-receipt-printing", "true");

    const raf = requestAnimationFrame(() => syncReceiptPageStyle(format));
    const timer = setTimeout(() => syncReceiptPageStyle(format), 50);
    const handleBeforePrint = () => syncReceiptPageStyle(format);
    window.addEventListener("beforeprint", handleBeforePrint);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
      window.removeEventListener("beforeprint", handleBeforePrint);
      rootEl.removeAttribute("data-receipt-printing");
      const existing = document.getElementById(PAGE_STYLE_ELEMENT_ID);
      if (existing) {
        existing.remove();
      }
    };
  }, [active, bill, format]);

  if (!isClient || !active || !bill) return null;

  return createPortal(
    <div
      id="receipt-print-root"
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed -left-[9999px] top-0 -z-50 opacity-0",
        format === "a4" ? "w-[182mm]" : "w-[75mm]"
      )}
    >
      <ReceiptDocument bill={bill} format={format} variant="print" />
    </div>,
    document.body
  );
}

/** Modal receipt preview retained for Bill History reprinting. */
export function BillReceipt({
  open,
  onOpenChange,
  bill,
  doneLabel = "Done / New Bill",
}: BillReceiptProps) {
  const [paperFormat, handleFormatChange] = useReceiptPaperFormat();
  const modKey = useModifierKeyLabel();

  if (!bill) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          className={cn(
            "print:hidden flex h-[min(680px,88dvh)] max-w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0",
            paperFormat === "a4"
              ? "w-[740px] sm:max-w-[min(740px,calc(100vw-2rem))]"
              : "w-[440px] sm:max-w-[min(440px,calc(100vw-2rem))]"
          )}
        >
          <DialogHeader className="shrink-0 border-b border-slate-200 px-5 py-3.5 pr-11 dark:border-[#343A40]">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  <ReceiptText size={16} />
                </div>
                <div className="min-w-0">
                  <DialogTitle className="text-sm font-bold text-slate-900 dark:text-white">
                    Receipt Preview
                  </DialogTitle>
                  <DialogDescription className="truncate text-[11px] text-slate-500 financial-value dark:text-slate-400">
                    {bill.billNumber} · Ready to print
                  </DialogDescription>
                </div>
              </div>

              <div
                className="flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 dark:border-[#343A40] dark:bg-[#141619]"
                role="group"
                aria-label="Receipt paper format"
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
                        "cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                        active
                          ? "bg-[#A11D20] text-white shadow-xs dark:bg-[#B91C1C]"
                          : "text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
                      )}
                    >
                      {fmt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </DialogHeader>

          <div className="erp-scroll min-h-0 flex-1 overflow-y-auto bg-slate-100/90 p-4 dark:bg-[#141619]">
            <ReceiptDocument
              bill={bill}
              format={paperFormat}
              variant="preview"
            />
          </div>

          <div className="shrink-0 flex items-center gap-2.5 border-t border-slate-200 bg-slate-50/75 px-5 py-3 dark:border-[#343A40] dark:bg-[#191C20]">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-9 flex-1 text-xs font-semibold focus-visible:ring-[#A11D20]"
            >
              {doneLabel}
            </Button>
            <Button
              type="button"
              onClick={() => triggerReceiptPrint(paperFormat)}
              className="h-9 flex-1 gap-1.5 bg-[#A11D20] text-xs font-bold text-white transition-colors duration-150 hover:bg-[#7A1216] focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
            >
              <Printer size={14} />
              <span>
                Print {paperFormat === "80mm" ? "80mm Receipt" : "A4 Invoice"}
              </span>
              <ShortcutHint
                keys={[modKey, "P"]}
                variant="primary"
                className="ml-0.5 hidden sm:inline-flex"
              />
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ReceiptPrintPortal active={open} bill={bill} format={paperFormat} />
    </>
  );
}
