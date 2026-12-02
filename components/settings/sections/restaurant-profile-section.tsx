"use client";

import { useRef, useState } from "react";
import { Building2, ImagePlus, Mail, MapPin, Phone, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BRAND_LOGO_SRC } from "@/components/brand/everykadai-logo";
import {
  SettingsFieldLabel,
  SettingsSectionCard,
} from "@/components/settings/settings-section-shell";
import type { RestaurantProfileSettings } from "@/features/settings/settings.types";
import { processRestaurantLogoFile } from "@/features/settings/settings-storage";

type RestaurantProfileSectionProps = {
  value: RestaurantProfileSettings;
  errors: Partial<Record<keyof RestaurantProfileSettings, string>>;
  isDirty?: boolean;
  onChange: (next: RestaurantProfileSettings) => void;
};

export function RestaurantProfileSection({
  value,
  errors,
  isDirty = false,
  onChange,
}: RestaurantProfileSectionProps) {
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [logoError, setLogoError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setLogoError("");
    setIsUploadingLogo(true);
    try {
      const dataUrl = await processRestaurantLogoFile(file);
      onChange({ ...value, logoDataUrl: dataUrl });
      toast.success("Logo updated in preview. Save changes to store it.");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Could not process logo image.";
      setLogoError(message);
      toast.error(message);
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const effectiveLogo = value.logoDataUrl || BRAND_LOGO_SRC;
  const fullAddress = [value.address, value.city, value.state, value.pinCode]
    .filter((part) => part.trim().length > 0)
    .join(", ");

  return (
    <SettingsSectionCard
      title="Restaurant Profile"
      description="Configure restaurant identity, tagline, contact details, and compliance IDs without making optional fields mandatory."
      icon={<Building2 size={17} />}
      isDirty={isDirty}
    >
      {/* Restaurant Profile Live Preview Card */}
      <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-4 dark:border-[#343A40] dark:bg-[#141619]">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Restaurant Profile Preview
          </span>
          <Badge variant="secondary">Counter Identity</Badge>
        </div>

        <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#1E2226]">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 dark:border-[#343A40]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={effectiveLogo}
                alt="Restaurant Profile Preview Logo"
                className="h-full w-full object-contain"
              />
            </div>

            <div className="min-w-0 space-y-1">
              <p className="truncate text-base font-extrabold text-slate-900 dark:text-white">
                {value.shopName.trim() || "EveryKadai Restaurant"}
              </p>
              <p className="truncate text-xs font-medium text-[#A11D20] dark:text-red-400">
                {value.tagline.trim() || "Every Shop. One Smart Platform."}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1">
                  <MapPin size={12} className="shrink-0" />
                  <span className="truncate max-w-[260px]">
                    {fullAddress || "Address not added yet"}
                  </span>
                </span>
                {value.phone.trim() && (
                  <span className="inline-flex items-center gap-1 financial-value">
                    <Phone size={12} className="shrink-0" />
                    <span>{value.phone}</span>
                  </span>
                )}
                {value.email.trim() && (
                  <span className="inline-flex items-center gap-1">
                    <Mail size={12} className="shrink-0" />
                    <span>{value.email}</span>
                  </span>
                )}
              </div>
            </div>
          </div>

          {(value.gstin.trim() || value.fssaiNumber.trim()) && (
            <div className="flex shrink-0 flex-wrap gap-1.5 sm:flex-col sm:items-end">
              {value.gstin.trim() && (
                <Badge variant="outline" className="text-[10.5px] financial-value">
                  GSTIN: {value.gstin.trim().toUpperCase()}
                </Badge>
              )}
              {value.fssaiNumber.trim() && (
                <Badge variant="outline" className="text-[10.5px] financial-value">
                  FSSAI: {value.fssaiNumber.trim()}
                </Badge>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Logo Upload & Change Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
        <div className="min-w-0">
          <p className="text-sm font-bold text-slate-900 dark:text-white">
            Restaurant Logo
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {value.logoDataUrl
              ? "Custom logo selected (PNG/JPG/WEBP stored in browser)."
              : "Using default EveryKadai emblem. Upload a square logo up to 2 MB."}
          </p>
          {logoError && (
            <p className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
              {logoError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleLogoUpload}
            className="hidden"
            aria-label="Upload restaurant logo"
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isUploadingLogo}
            onClick={() => fileInputRef.current?.click()}
            className="h-9 gap-1.5 px-3 text-xs font-semibold focus-visible:ring-[#A11D20]"
          >
            <ImagePlus size={14} />
            <span>
              {isUploadingLogo
                ? "Processing..."
                : value.logoDataUrl
                ? "Change Logo"
                : "Upload Logo"}
            </span>
          </Button>
          {value.logoDataUrl && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange({ ...value, logoDataUrl: "" })}
              className="h-9 gap-1 px-2.5 text-xs font-semibold text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <Trash2 size={13} />
              <span>Remove</span>
            </Button>
          )}
        </div>
      </div>

      {/* Form Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="profile-shop-name"
            label="Restaurant Name"
          />
          <Input
            id="profile-shop-name"
            value={value.shopName}
            onChange={(e) => onChange({ ...value, shopName: e.target.value })}
            placeholder="e.g. EveryKadai Restaurant & Tiffins"
            aria-invalid={Boolean(errors.shopName)}
            className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
          {errors.shopName && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {errors.shopName}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="profile-tagline"
            label="Restaurant Tagline"
            tooltip="Short subtitle printed beneath your shop title in invoice and profile headers."
          />
          <Input
            id="profile-tagline"
            value={value.tagline}
            onChange={(e) => onChange({ ...value, tagline: e.target.value })}
            placeholder="e.g. Authentic South Indian & Chinese Kitchen"
            aria-invalid={Boolean(errors.tagline)}
            className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
          {errors.tagline && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {errors.tagline}
            </p>
          )}
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <SettingsFieldLabel htmlFor="profile-address" label="Address" />
          <Input
            id="profile-address"
            value={value.address}
            onChange={(e) => onChange({ ...value, address: e.target.value })}
            placeholder="Building / Door No., Street Name, Landmark"
            className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel htmlFor="profile-city" label="City" />
          <Input
            id="profile-city"
            value={value.city}
            onChange={(e) => onChange({ ...value, city: e.target.value })}
            placeholder="e.g. Chennai"
            className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <SettingsFieldLabel htmlFor="profile-state" label="State" />
            <Input
              id="profile-state"
              value={value.state}
              onChange={(e) => onChange({ ...value, state: e.target.value })}
              placeholder="e.g. Tamil Nadu"
              className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            />
          </div>

          <div className="space-y-1.5">
            <SettingsFieldLabel htmlFor="profile-pin" label="PIN Code" />
            <Input
              id="profile-pin"
              value={value.pinCode}
              maxLength={6}
              inputMode="numeric"
              onChange={(e) => onChange({ ...value, pinCode: e.target.value })}
              placeholder="e.g. 600001"
              aria-invalid={Boolean(errors.pinCode)}
              className="h-10 financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            />
            {errors.pinCode && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {errors.pinCode}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel htmlFor="profile-phone" label="Phone Number" />
          <Input
            id="profile-phone"
            type="tel"
            value={value.phone}
            onChange={(e) => onChange({ ...value, phone: e.target.value })}
            placeholder="e.g. +91 98765 43210"
            aria-invalid={Boolean(errors.phone)}
            className="h-10 financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
          {errors.phone && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {errors.phone}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel htmlFor="profile-email" label="Email Address" />
          <Input
            id="profile-email"
            type="email"
            value={value.email}
            onChange={(e) => onChange({ ...value, email: e.target.value })}
            placeholder="e.g. counter@everykadai.in"
            aria-invalid={Boolean(errors.email)}
            className="h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
          {errors.email && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {errors.email}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="profile-gstin"
            label="GSTIN (Optional)"
            tooltip="15-character Goods & Services Tax Identification Number shown on tax bills."
          />
          <Input
            id="profile-gstin"
            value={value.gstin}
            maxLength={15}
            onChange={(e) =>
              onChange({ ...value, gstin: e.target.value.toUpperCase() })
            }
            placeholder="e.g. 33AABCE1234F1Z5"
            aria-invalid={Boolean(errors.gstin)}
            className="h-10 uppercase financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
          {errors.gstin && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {errors.gstin}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="profile-fssai"
            label="FSSAI License Number (Optional)"
            tooltip="14-digit Food Safety and Standards Authority of India license number."
          />
          <Input
            id="profile-fssai"
            value={value.fssaiNumber}
            maxLength={14}
            inputMode="numeric"
            onChange={(e) =>
              onChange({ ...value, fssaiNumber: e.target.value })
            }
            placeholder="14-digit FSSAI license number"
            aria-invalid={Boolean(errors.fssaiNumber)}
            className="h-10 financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
          {errors.fssaiNumber && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {errors.fssaiNumber}
            </p>
          )}
        </div>
      </div>
    </SettingsSectionCard>
  );
}
