"use client";

import { FileText, Receipt } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SettingsFieldLabel,
  SettingsNoticeBanner,
  SettingsSectionCard,
  SettingsToggleRow,
} from "@/components/settings/settings-section-shell";
import type {
  BillingInvoiceSettings,
  DefaultBillingTypeOption,
  DiscountBehaviorOption,
  InvoiceLayoutOption,
  InvoiceNumberFormatOption,
  RestaurantProfileSettings,
} from "@/features/settings/settings.types";

type BillingInvoiceSectionProps = {
  value: BillingInvoiceSettings;
  errors: Partial<Record<keyof BillingInvoiceSettings, string>>;
  profile: RestaurantProfileSettings;
  isDirty?: boolean;
  onChange: (next: BillingInvoiceSettings) => void;
};

function formatSampleInvoiceId(cfg: BillingInvoiceSettings): string {
  const prefix = (cfg.invoicePrefix || "BILL-").trim().toUpperCase();
  if (cfg.invoiceNumberFormat === "PREFIX-SEQ") {
    return `${prefix}${cfg.startingInvoiceNumber || 1001}`;
  }
  if (cfg.invoiceNumberFormat === "PREFIX-YYYYMMDD-SEQ") {
    return `${prefix}20261202-${cfg.startingInvoiceNumber || 1001}`;
  }
  return `${prefix}1733128000`;
}

export function BillingInvoiceSection({
  value,
  errors,
  profile,
  isDirty = false,
  onChange,
}: BillingInvoiceSectionProps) {
  const sampleNumber = formatSampleInvoiceId(value);

  return (
    <SettingsSectionCard
      title="Billing & Invoice Settings"
      description="Configure invoice numbering format, layout preferences, default notes, customer visibility, and footer text."
      icon={<FileText size={17} />}
      isDirty={isDirty}
    >
      <SettingsNoticeBanner
        tone="info"
        title="Existing Invoice Generation Preserved"
        description="Checkout continues recording BILL- timestamps safely so historical orders remain valid. These settings manage counter invoice preferences without altering live numbering logic."
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Controls Column */}
        <div className="space-y-4 xl:col-span-7">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <SettingsFieldLabel
                htmlFor="invoice-prefix"
                label="Invoice Prefix"
                tooltip="Short uppercase prefix shown before sequential or timestamp bill numbers (e.g. BILL- or EK-)."
              />
              <Input
                id="invoice-prefix"
                maxLength={10}
                value={value.invoicePrefix}
                onChange={(e) =>
                  onChange({
                    ...value,
                    invoicePrefix: e.target.value.toUpperCase(),
                  })
                }
                placeholder="BILL-"
                aria-invalid={Boolean(errors.invoicePrefix)}
                className="h-10 uppercase financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              />
              {errors.invoicePrefix && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {errors.invoicePrefix}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <SettingsFieldLabel
                htmlFor="invoice-format"
                label="Invoice Numbering Format"
                tooltip="Timestamp format guarantees unique bill IDs in offline browser storage without colliding."
              />
              <Select
                value={value.invoiceNumberFormat}
                onValueChange={(val) =>
                  onChange({
                    ...value,
                    invoiceNumberFormat: val as InvoiceNumberFormatOption,
                  })
                }
              >
                <SelectTrigger
                  id="invoice-format"
                  className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PREFIX-TIMESTAMP">
                    Prefix + Timestamp (Current POS Engine)
                  </SelectItem>
                  <SelectItem value="PREFIX-YYYYMMDD-SEQ">
                    Prefix + YYYYMMDD + Sequence
                  </SelectItem>
                  <SelectItem value="PREFIX-SEQ">
                    Prefix + Sequential Counter
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <SettingsFieldLabel
                htmlFor="invoice-start-num"
                label="Next / Starting Invoice Number"
              />
              <Input
                id="invoice-start-num"
                type="number"
                min={1}
                disabled={value.invoiceNumberFormat === "PREFIX-TIMESTAMP"}
                value={value.startingInvoiceNumber}
                onChange={(e) =>
                  onChange({
                    ...value,
                    startingInvoiceNumber: Number(e.target.value) || 1,
                  })
                }
                aria-invalid={Boolean(errors.startingInvoiceNumber)}
                className="h-10 financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              />
              {errors.startingInvoiceNumber && (
                <p className="text-xs text-red-600 dark:text-red-400">
                  {errors.startingInvoiceNumber}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <SettingsFieldLabel
                htmlFor="invoice-billing-type"
                label="Default Billing Mode"
              />
              <Select
                value={value.defaultBillingType}
                onValueChange={(val) =>
                  onChange({
                    ...value,
                    defaultBillingType: val as DefaultBillingTypeOption,
                  })
                }
              >
                <SelectTrigger
                  id="invoice-billing-type"
                  className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="non-gst">Non-GST Bill (Default)</SelectItem>
                  <SelectItem value="gst">GST Tax Invoice</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <SettingsFieldLabel
                htmlFor="invoice-layout"
                label="Invoice Layout Preference"
              />
              <Select
                value={value.invoiceLayout}
                onValueChange={(val) =>
                  onChange({
                    ...value,
                    invoiceLayout: val as InvoiceLayoutOption,
                  })
                }
              >
                <SelectTrigger
                  id="invoice-layout"
                  className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="thermal-compact">
                    Compact Counter Slip
                  </SelectItem>
                  <SelectItem value="standard-a4">
                    Standard A4 Restaurant Invoice
                  </SelectItem>
                  <SelectItem value="detailed">
                    Detailed Itemized + Tax Summary
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5">
              <SettingsFieldLabel
                htmlFor="invoice-discount-behavior"
                label="Default Discount Behavior"
              />
              <Select
                value={value.defaultDiscountBehavior}
                onValueChange={(val) =>
                  onChange({
                    ...value,
                    defaultDiscountBehavior: val as DiscountBehaviorOption,
                  })
                }
              >
                <SelectTrigger
                  id="invoice-discount-behavior"
                  className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No automatic discount</SelectItem>
                  <SelectItem value="item">Item-level preference</SelectItem>
                  <SelectItem value="bill">Bill-level preference</SelectItem>
                  <SelectItem value="both">Both item &amp; bill level</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <SettingsFieldLabel
                htmlFor="invoice-notes"
                label="Default Invoice Notes"
              />
              <Input
                id="invoice-notes"
                value={value.defaultInvoiceNotes}
                onChange={(e) =>
                  onChange({ ...value, defaultInvoiceNotes: e.target.value })
                }
                placeholder="e.g. All prices in INR. Inclusive counter service."
                className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <SettingsFieldLabel
                htmlFor="invoice-footer-msg"
                label="Bill Footer Message"
              />
              <Input
                id="invoice-footer-msg"
                value={value.invoiceFooterMessage}
                onChange={(e) =>
                  onChange({ ...value, invoiceFooterMessage: e.target.value })
                }
                placeholder="Thank you for dining with us! Visit again."
                className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              />
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <SettingsFieldLabel
                htmlFor="invoice-terms"
                label="Terms & Conditions"
              />
              <textarea
                id="invoice-terms"
                rows={3}
                value={value.termsAndConditions}
                onChange={(e) =>
                  onChange({ ...value, termsAndConditions: e.target.value })
                }
                placeholder="Optional invoice terms..."
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-xs outline-none transition-[color,border-color,box-shadow] placeholder:text-slate-400 focus-visible:border-[#A11D20] focus-visible:ring-3 focus-visible:ring-[#A11D20]/15 dark:border-[#343A40] dark:bg-[#141619] dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>
          </div>

          <div className="space-y-2.5">
            <SettingsToggleRow
              id="invoice-show-customer"
              label="Show customer information block on invoice"
              description="Include walk-in/guest customer label rows inside invoice previews."
              checked={value.showCustomerDetails}
              onCheckedChange={(checked) =>
                onChange({ ...value, showCustomerDetails: checked })
              }
            />
            <SettingsToggleRow
              id="invoice-show-gst"
              label="Show GST breakdown summary on invoice"
              description="Display CGST/SGST line breakdown when tax rate applies."
              checked={value.showGstBreakdown}
              onCheckedChange={(checked) =>
                onChange({ ...value, showGstBreakdown: checked })
              }
            />
          </div>
        </div>

        {/* Live Invoice Preview */}
        <div className="xl:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 dark:border-[#343A40] dark:bg-[#141619]">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <Receipt
                  size={14}
                  className="text-[#A11D20] dark:text-red-400"
                />
                <span>Live Invoice Preview</span>
              </div>
              <Badge
                variant={value.defaultBillingType === "gst" ? "brand" : "secondary"}
              >
                {value.defaultBillingType === "gst" ? "GST Mode" : "Non-GST"}
              </Badge>
            </div>

            <div className="rounded-lg border border-slate-200 bg-white p-4 text-xs text-slate-800 shadow-2xs dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200">
              <div className="border-b border-dashed border-slate-300 pb-2.5 text-center dark:border-[#3F4750]">
                <p className="text-sm font-black text-slate-900 dark:text-white">
                  {profile.shopName || "EVERYKADAI RESTAURANT"}
                </p>
                {profile.tagline && (
                  <p className="mt-0.5 text-[10.5px] text-slate-500 dark:text-slate-400">
                    {profile.tagline}
                  </p>
                )}
                {profile.gstin && value.defaultBillingType === "gst" && (
                  <p className="mt-0.5 text-[10.5px] font-semibold text-slate-600 financial-value dark:text-slate-400">
                    GSTIN: {profile.gstin}
                  </p>
                )}
              </div>

              <div className="mt-2.5 space-y-1 border-b border-dashed border-slate-200 pb-2.5 text-[11px] dark:border-[#343A40]">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-slate-400">
                    Invoice No:
                  </span>
                  <span className="font-bold text-slate-900 financial-value dark:text-white">
                    {sampleNumber}
                  </span>
                </div>
                {value.showCustomerDetails && (
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">
                      Customer:
                    </span>
                    <span className="font-medium">Walk-in Guest</span>
                  </div>
                )}
              </div>

              <div className="mt-2.5 space-y-1 text-[11px] financial-value">
                <div className="flex justify-between">
                  <span>2 × Plain Dosa</span>
                  <span>₹100.00</span>
                </div>
                <div className="flex justify-between">
                  <span>1 × Filter Coffee</span>
                  <span>₹20.00</span>
                </div>
              </div>

              <div className="mt-2.5 space-y-1 border-t border-slate-200 pt-2 text-[11px] financial-value dark:border-[#343A40]">
                <div className="flex justify-between text-slate-500 dark:text-slate-400">
                  <span>Subtotal</span>
                  <span>₹120.00</span>
                </div>
                {value.showGstBreakdown && (
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>CGST + SGST (0%)</span>
                    <span>₹0.00</span>
                  </div>
                )}
                <div className="flex justify-between pt-1 text-xs font-extrabold text-[#A11D20] dark:text-red-400">
                  <span>Grand Total</span>
                  <span>₹120.00</span>
                </div>
              </div>

              {(value.defaultInvoiceNotes ||
                value.invoiceFooterMessage ||
                value.termsAndConditions) && (
                <div className="mt-3 border-t border-dashed border-slate-200 pt-2.5 text-center dark:border-[#343A40]">
                  {value.defaultInvoiceNotes && (
                    <p className="text-[10.5px] text-slate-500 dark:text-slate-400">
                      {value.defaultInvoiceNotes}
                    </p>
                  )}
                  {value.invoiceFooterMessage && (
                    <p className="mt-1 font-semibold text-slate-700 dark:text-slate-200">
                      {value.invoiceFooterMessage}
                    </p>
                  )}
                  {value.termsAndConditions && (
                    <p className="mt-1 text-[10px] leading-snug text-slate-500 dark:text-slate-400">
                      {value.termsAndConditions}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </SettingsSectionCard>
  );
}
