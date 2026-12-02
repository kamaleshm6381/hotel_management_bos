"use client";

import { Printer } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BRAND_LOGO_SRC } from "@/components/brand/everykadai-logo";
import {
  SettingsFieldLabel,
  SettingsNoticeBanner,
  SettingsSectionCard,
  SettingsToggleRow,
} from "@/components/settings/settings-section-shell";
import type {
  BillingInvoiceSettings,
  PrinterPreferenceOption,
  ReceiptPaperSizeOption,
  ReceiptPrintingSettings,
  RestaurantProfileSettings,
} from "@/features/settings/settings.types";
import { cn } from "@/lib/utils";

type ReceiptPrintingSectionProps = {
  value: ReceiptPrintingSettings;
  profile: RestaurantProfileSettings;
  billingInvoice: BillingInvoiceSettings;
  isDirty?: boolean;
  onChange: (next: ReceiptPrintingSettings) => void;
};

export function ReceiptPrintingSection({
  value,
  profile,
  billingInvoice,
  isDirty = false,
  onChange,
}: ReceiptPrintingSectionProps) {
  const logoSrc = profile.logoDataUrl || BRAND_LOGO_SRC;
  const addressLine = [
    profile.address,
    profile.city,
    profile.state,
    profile.pinCode,
  ]
    .filter((part) => part.trim().length > 0)
    .join(", ");

  return (
    <SettingsSectionCard
      title="Receipt & Printing Settings"
      description="Configure paper roll size, print confirmations, receipt header/footer content, and preview the live output."
      icon={<Printer size={17} />}
      badge={
        <Badge variant="secondary" className="uppercase financial-value">
          {value.paperSize} · {value.copies}{" "}
          {value.copies === 1 ? "copy" : "copies"}
        </Badge>
      }
      isDirty={isDirty}
    >
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-4 xl:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <SettingsFieldLabel
                htmlFor="receipt-paper-size"
                label="Receipt Paper Size"
                tooltip="58mm fits portable mini thermal printers; 80mm matches standard counter POS rolls; A4 fits office printers."
              />
              <Select
                value={value.paperSize}
                onValueChange={(val) =>
                  onChange({
                    ...value,
                    paperSize: val as ReceiptPaperSizeOption,
                  })
                }
              >
                <SelectTrigger
                  id="receipt-paper-size"
                  className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="58mm">
                    58mm Compact Thermal Roll
                  </SelectItem>
                  <SelectItem value="80mm">
                    80mm Standard Thermal Roll (Active Print)
                  </SelectItem>
                  <SelectItem value="a4">
                    A4 Portrait Invoice (Active Print)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <SettingsFieldLabel
                htmlFor="receipt-copies"
                label="Receipt Copies"
              />
              <Select
                value={String(value.copies)}
                onValueChange={(val) =>
                  onChange({
                    ...value,
                    copies: (Number(val) || 1) as 1 | 2 | 3,
                  })
                }
              >
                <SelectTrigger
                  id="receipt-copies"
                  className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">1 Copy (Customer Only)</SelectItem>
                  <SelectItem value="2">
                    2 Copies (Customer + Counter)
                  </SelectItem>
                  <SelectItem value="3">
                    3 Copies (Customer + Kitchen + Counter)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <SettingsFieldLabel
                htmlFor="receipt-printer-pref"
                label="Printer Preference"
                tooltip="Printing uses your operating system browser print dialog without native ESC/POS USB driver dependencies."
              />
              <Select
                value={value.printerPreference}
                onValueChange={(val) =>
                  onChange({
                    ...value,
                    printerPreference: val as PrinterPreferenceOption,
                  })
                }
              >
                <SelectTrigger
                  id="receipt-printer-pref"
                  className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="browser-default">
                    Browser Print Dialog (Default OS Printer Queue)
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <SettingsFieldLabel
                htmlFor="receipt-header-text"
                label="Receipt Header Subtitle"
              />
              <Input
                id="receipt-header-text"
                value={value.receiptHeaderText}
                onChange={(e) =>
                  onChange({ ...value, receiptHeaderText: e.target.value })
                }
                placeholder="Restaurant & Billing Receipt"
                className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <SettingsToggleRow
              id="receipt-auto-print"
              label="Auto-print after billing"
              badgeText="Preference"
              description="Marks preference to open print immediately when payment is completed."
              checked={value.autoPrintAfterBilling}
              onCheckedChange={(checked) =>
                onChange({ ...value, autoPrintAfterBilling: checked })
              }
            />
            <SettingsToggleRow
              id="receipt-confirm-print"
              label="Show print confirmation prompt"
              description="Asks cashier before invoking browser print spooling."
              checked={value.confirmBeforePrint}
              onCheckedChange={(checked) =>
                onChange({ ...value, confirmBeforePrint: checked })
              }
            />
            <SettingsToggleRow
              id="receipt-show-logo"
              label="Show restaurant logo on receipt"
              description="Renders EveryKadai emblem or your uploaded restaurant logo."
              checked={value.showLogo}
              onCheckedChange={(checked) =>
                onChange({ ...value, showLogo: checked })
              }
            />
            <SettingsToggleRow
              id="receipt-show-address"
              label="Show restaurant details (address & contact)"
              description="Includes saved restaurant address, phone, and FSSAI details in header."
              checked={value.showAddressAndContact}
              onCheckedChange={(checked) =>
                onChange({ ...value, showAddressAndContact: checked })
              }
            />
            <SettingsToggleRow
              id="receipt-show-gst"
              label="Show GST details & tax line"
              description="Displays GSTIN and tax summary lines when applicable."
              checked={value.showGstDetails}
              onCheckedChange={(checked) =>
                onChange({ ...value, showGstDetails: checked })
              }
            />
            <SettingsToggleRow
              id="receipt-show-payment"
              label="Show payment method breakdown"
              description="Includes Cash, UPI, Card, or Split details on receipt."
              checked={value.showPaymentMethod}
              onCheckedChange={(checked) =>
                onChange({ ...value, showPaymentMethod: checked })
              }
            />
            <SettingsToggleRow
              id="receipt-show-customer"
              label="Show customer information block"
              description="Adds guest label row in invoice header."
              checked={value.showCustomerInfo}
              onCheckedChange={(checked) =>
                onChange({ ...value, showCustomerInfo: checked })
              }
            />
            <SettingsToggleRow
              id="receipt-show-footer"
              label="Show receipt footer & notes"
              description="Displays invoice footer thank-you message at bottom."
              checked={value.showFooter}
              onCheckedChange={(checked) =>
                onChange({ ...value, showFooter: checked })
              }
            />
          </div>

          <SettingsNoticeBanner
            tone="info"
            title="Printing Integration Notice"
            description="Existing 80mm thermal and A4 browser print layouts remain active. Direct USB/Bluetooth hardware driver routing is not implemented in this browser frontend."
          />
        </div>

        {/* Realistic Live Receipt Preview */}
        <div className="xl:col-span-5">
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-100/80 p-4 dark:border-[#343A40] dark:bg-[#141619]">
            <div className="mb-3 flex w-full items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <span>Live Receipt Preview</span>
              <span className="financial-value">
                {value.paperSize === "58mm"
                  ? "58mm Roll"
                  : value.paperSize === "a4"
                  ? "A4 Sheet"
                  : "80mm Roll"}
              </span>
            </div>

            <div
              className={cn(
                "w-full rounded-lg border border-slate-300 bg-white p-3.5 text-slate-900 shadow-xs transition-all duration-150 motion-reduce:transition-none",
                value.paperSize === "58mm"
                  ? "max-w-[235px] font-mono text-[10.5px]"
                  : value.paperSize === "a4"
                  ? "max-w-full font-sans text-xs"
                  : "max-w-[305px] font-mono text-[11.5px]"
              )}
            >
              {/* Shop Header */}
              <div className="border-b border-dashed border-slate-300 pb-2 text-center">
                {value.showLogo && (
                  <div className="mb-1.5 flex justify-center">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={logoSrc}
                      alt="Receipt Logo Preview"
                      className="h-8 w-8 rounded border border-slate-200 object-contain p-0.5"
                    />
                  </div>
                )}
                <p className="text-sm font-black tracking-tight text-slate-900">
                  {profile.shopName.trim() || "EVERYKADAI"}
                </p>
                {value.receiptHeaderText.trim() && (
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-700">
                    {value.receiptHeaderText}
                  </p>
                )}
                {profile.tagline.trim() && (
                  <p className="text-[10px] text-slate-500">{profile.tagline}</p>
                )}
                {value.showAddressAndContact && (
                  <p className="mt-0.5 text-[10px] text-slate-600">
                    {addressLine || "Chennai, Tamil Nadu"}
                    {profile.phone.trim() ? ` · ${profile.phone}` : ""}
                  </p>
                )}
                {value.showGstDetails && profile.gstin.trim() && (
                  <p className="mt-0.5 text-[10px] font-semibold text-slate-700 financial-value">
                    GSTIN: {profile.gstin.toUpperCase()}
                  </p>
                )}
              </div>

              {/* Metadata */}
              <div className="space-y-0.5 border-b border-dashed border-slate-300 py-1.5 text-[10.5px] financial-value">
                <div className="flex justify-between">
                  <span className="text-slate-500">Bill No:</span>
                  <span className="font-bold">
                    {billingInvoice.invoicePrefix || "BILL-"}1008
                  </span>
                </div>
                {value.showCustomerInfo && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Customer:</span>
                    <span>Counter Guest</span>
                  </div>
                )}
              </div>

              {/* Items */}
              <div className="space-y-1 border-b border-dashed border-slate-300 py-2 text-[10.5px] financial-value">
                <div className="flex justify-between">
                  <span>1 × Masala Dosa</span>
                  <span>₹60.00</span>
                </div>
                <div className="flex justify-between">
                  <span>2 × Filter Coffee</span>
                  <span>₹40.00</span>
                </div>
              </div>

              {/* Totals */}
              <div className="space-y-0.5 py-2 text-[11px] financial-value">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span>₹100.00</span>
                </div>
                {value.showGstDetails && (
                  <div className="flex justify-between text-slate-600">
                    <span>Tax (0%)</span>
                    <span>₹0.00</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-800 pt-1 font-extrabold text-slate-900">
                  <span>TOTAL</span>
                  <span>₹100.00</span>
                </div>
                {value.showPaymentMethod && (
                  <div className="flex justify-between pt-1 text-[10px] text-slate-600">
                    <span>Paid Via:</span>
                    <span className="font-semibold">CASH</span>
                  </div>
                )}
              </div>

              {/* Footer */}
              {value.showFooter && (
                <div className="border-t border-dashed border-slate-300 pt-2 text-center text-[10px] text-slate-600">
                  <p className="font-semibold text-slate-800">
                    {billingInvoice.invoiceFooterMessage ||
                      "Thank you for dining with us!"}
                  </p>
                  {billingInvoice.defaultInvoiceNotes && (
                    <p className="mt-0.5 text-[9.5px] text-slate-500">
                      {billingInvoice.defaultInvoiceNotes}
                    </p>
                  )}
                  <p className="mt-0.5 text-[9.5px] text-slate-400">
                    Copy 1 of {value.copies} · EveryKadai POS
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </SettingsSectionCard>
  );
}
