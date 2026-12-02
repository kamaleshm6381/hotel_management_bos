"use client";

import { LayoutGrid } from "lucide-react";
import { toast } from "sonner";

import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ThemeSettingsCard } from "@/components/settings/theme-settings";
import { DisplaySettingsCard } from "@/components/settings/display-settings";
import {
  SettingsSectionCard,
  SettingsToggleRow,
} from "@/components/settings/settings-section-shell";
import type {
  AppearancePreferencesSettings,
  UiDensityOption,
} from "@/features/settings/settings.types";

type AppearanceDisplaySectionProps = {
  value: AppearancePreferencesSettings;
  onImmediateUpdate: (next: AppearancePreferencesSettings) => boolean;
};

export function AppearanceDisplaySection({
  value,
  onImmediateUpdate,
}: AppearanceDisplaySectionProps) {
  const handleDensityChange = (density: UiDensityOption) => {
    const ok = onImmediateUpdate({ ...value, density });
    if (ok) {
      toast.success(
        density === "compact"
          ? "Compact workspace density enabled"
          : "Comfortable workspace density enabled"
      );
    }
  };

  const handleReduceMotionChange = (reduceMotion: boolean) => {
    const ok = onImmediateUpdate({ ...value, reduceMotion });
    if (ok) {
      toast.success(
        reduceMotion
          ? "Reduced motion enabled"
          : "Standard transitions enabled"
      );
    }
  };

  return (
    <div className="space-y-4">
      <ThemeSettingsCard />
      <DisplaySettingsCard />

      <SettingsSectionCard
        title="Additional Appearance Preferences"
        description="Immediate visual ergonomics tailored for counter speed and reduced-motion accessibility."
        icon={<LayoutGrid size={17} />}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="appearance-density" className="text-xs font-semibold">
              Interface Density
            </Label>
            <Select
              value={value.density}
              onValueChange={(val) =>
                handleDensityChange(val as UiDensityOption)
              }
            >
              <SelectTrigger
                id="appearance-density"
                className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="comfortable">
                  Comfortable (Standard ERP Spacing)
                </SelectItem>
                <SelectItem value="compact">
                  Compact (Tighter Table Padding)
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <SettingsToggleRow
          id="appearance-reduce-motion"
          label="Reduce UI animations & motion"
          description="Minimizes transitions and animated movement alongside your OS prefers-reduced-motion setting."
          checked={value.reduceMotion}
          onCheckedChange={handleReduceMotionChange}
        />
      </SettingsSectionCard>
    </div>
  );
}
