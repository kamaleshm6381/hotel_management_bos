"use client";

import { Percent } from "lucide-react";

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
  DefaultGstSlabOption,
  PriceTaxModeOption,
  TaxGstSettings,
} from "@/features/settings/settings.types";

type TaxGstSectionProps = {
  value: TaxGstSettings;
  isDirty?: boolean;
  onChange: (next: TaxGstSettings) => void;
};

export function TaxGstSection({
  value,
  isDirty = false,
  onChange,
}: TaxGstSectionProps) {
  return (
    <SettingsSectionCard
      title="Tax & GST Settings"
      description="Store GST profile preferences, tax exclusivity mode, and invoice display preferences."
      icon={<Percent size={17} />}
      badge={
        <Badge variant="secondary" className="font-semibold">
          Preference Profile
        </Badge>
      }
      isDirty={isDirty}
    >
      <SettingsNoticeBanner
        tone="warning"
        title="Existing GST Calculations Preserved"
        description="These preferences do not inject custom tax math into live checkout or alter stored bill tax values. Active POS billing continues using existing non-GST / zero-tax rules safely."
      />

      <SettingsToggleRow
        id="tax-gst-enabled"
        label="Enable GST Tax Profile Preference"
        description="Marks whether restaurant billing is categorized for GST tax mode or standard non-GST receipts."
        checked={value.gstEnabled}
        onCheckedChange={(checked) =>
          onChange({
            ...value,
            gstEnabled: checked,
            defaultGstBehavior:
              checked && value.defaultGstBehavior === "non-gst"
                ? "gst-5"
                : !checked
                ? "non-gst"
                : value.defaultGstBehavior,
          })
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="tax-default-gst"
            label="Default GST Rate Preference"
            tooltip="Typical standalone restaurants in India charge 5% GST without ITC or operate as Non-GST composition."
          />
          <Select
            value={value.defaultGstBehavior}
            onValueChange={(val) =>
              onChange({
                ...value,
                defaultGstBehavior: val as DefaultGstSlabOption,
                gstEnabled: val !== "non-gst",
              })
            }
          >
            <SelectTrigger
              id="tax-default-gst"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="non-gst">
                Non-GST / 0% (Current POS Default)
              </SelectItem>
              <SelectItem value="gst-5">
                Restaurant Standard GST (5%)
              </SelectItem>
              <SelectItem value="gst-12">Hotel / Package GST (12%)</SelectItem>
              <SelectItem value="gst-18">Standard Services GST (18%)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="tax-price-mode"
            label="Tax Pricing Preference"
            tooltip="Tax-Inclusive means dish prices already contain GST; Tax-Exclusive adds GST on top of menu rates."
          />
          <Select
            value={value.priceTaxMode}
            onValueChange={(val) =>
              onChange({
                ...value,
                priceTaxMode: val as PriceTaxModeOption,
              })
            }
          >
            <SelectTrigger
              id="tax-price-mode"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="exclusive">
                Tax-Exclusive (Added on top of subtotal)
              </SelectItem>
              <SelectItem value="inclusive">
                Tax-Inclusive (Included in menu price)
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <SettingsToggleRow
        id="tax-display-breakdown"
        label="Display CGST & SGST breakdown preference"
        description="Shows CGST / SGST line labels on tax-eligible invoice layouts."
        checked={value.displayGstBreakdown}
        onCheckedChange={(checked) =>
          onChange({ ...value, displayGstBreakdown: checked })
        }
      />
    </SettingsSectionCard>
  );
}
