"use client";

import { Sliders, Volume2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SettingsFieldLabel,
  SettingsSectionCard,
  SettingsToggleRow,
} from "@/components/settings/settings-section-shell";
import type {
  AppLanguageOption,
  DateFormatOption,
  DefaultBillingScreenOption,
  DefaultDashboardViewOption,
  GeneralSettings,
  StartupPreferenceOption,
  TimeFormatOption,
} from "@/features/settings/settings.types";
import { playFeedbackBeep } from "@/features/settings/settings-storage";

type GeneralSettingsSectionProps = {
  value: GeneralSettings;
  isDirty?: boolean;
  onChange: (next: GeneralSettings) => void;
};

export function GeneralSettingsSection({
  value,
  isDirty = false,
  onChange,
}: GeneralSettingsSectionProps) {
  return (
    <SettingsSectionCard
      title="General Settings"
      description="Configure regional formatting, counter startup preferences, confirmation safeguards, and sound feedback."
      icon={<Sliders size={17} />}
      isDirty={isDirty}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="general-language"
            label="Application Language"
          />
          <Select
            value={value.language}
            onValueChange={(val) =>
              onChange({ ...value, language: val as AppLanguageOption })
            }
          >
            <SelectTrigger
              id="general-language"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en-IN">English (India)</SelectItem>
              <SelectItem value="en-US">English (International)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="general-currency"
            label="Currency"
            tooltip="EveryKadai formats all POS amounts, totals, and reports using standard Indian Rupee (en-IN) grouping."
          />
          <Select value={value.currency} disabled>
            <SelectTrigger
              id="general-currency"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="INR">Indian Rupee (₹ INR)</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Standard INR formatting (`en-IN`) is active across POS modules.
          </p>
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="general-date-format"
            label="Date Format"
          />
          <Select
            value={value.dateFormat}
            onValueChange={(val) =>
              onChange({ ...value, dateFormat: val as DateFormatOption })
            }
          >
            <SelectTrigger
              id="general-date-format"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="DD/MM/YYYY">DD/MM/YYYY (02/12/2026)</SelectItem>
              <SelectItem value="DD MMM YYYY">
                DD MMM YYYY (02 Dec 2026)
              </SelectItem>
              <SelectItem value="YYYY-MM-DD">YYYY-MM-DD (2026-12-02)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="general-time-format"
            label="Time Format"
          />
          <Select
            value={value.timeFormat}
            onValueChange={(val) =>
              onChange({ ...value, timeFormat: val as TimeFormatOption })
            }
          >
            <SelectTrigger
              id="general-time-format"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="12h">12-Hour (02:30 PM)</SelectItem>
              <SelectItem value="24h">24-Hour (14:30)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="general-default-dashboard"
            label="Default Dashboard Page"
          />
          <Select
            value={value.defaultDashboardView}
            onValueChange={(val) =>
              onChange({
                ...value,
                defaultDashboardView: val as DefaultDashboardViewOption,
              })
            }
          >
            <SelectTrigger
              id="general-default-dashboard"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="/overview">
                Billing Overview (Analytics)
              </SelectItem>
              <SelectItem value="/">Billing Counter (POS)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="general-billing-screen"
            label="Default Billing Screen"
          />
          <Select
            value={value.defaultBillingScreen}
            onValueChange={(val) =>
              onChange({
                ...value,
                defaultBillingScreen: val as DefaultBillingScreenOption,
              })
            }
          >
            <SelectTrigger
              id="general-billing-screen"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pos-split">
                Split View (Menu + Current Bill)
              </SelectItem>
              <SelectItem value="menu-focus">
                Fast Counter Grid Focus
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
          <SettingsFieldLabel
            htmlFor="general-startup"
            label="Startup Preferences"
            tooltip="Controls the preferred initial workflow focus after opening the counter application."
          />
          <Select
            value={value.startupPreference}
            onValueChange={(val) =>
              onChange({
                ...value,
                startupPreference: val as StartupPreferenceOption,
              })
            }
          >
            <SelectTrigger
              id="general-startup"
              className="h-10 w-full sm:max-w-sm focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="counter-ready">
                Open Billing Counter Ready for New Orders
              </SelectItem>
              <SelectItem value="overview-first">
                Open Daily Overview Summary on Startup
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <SettingsToggleRow
          id="general-confirm-delete"
          label="Confirm before deleting records"
          description="Show a confirmation dialog before deleting menu dishes, ingredients, or stock records."
          checked={value.confirmBeforeDelete}
          onCheckedChange={(checked) =>
            onChange({ ...value, confirmBeforeDelete: checked })
          }
        />

        <SettingsToggleRow
          id="general-confirm-cancel"
          label="Confirm before cancelling a bill"
          description="Require cashier confirmation before clearing items or voiding a bill draft."
          checked={value.confirmBeforeCancelBill}
          onCheckedChange={(checked) =>
            onChange({ ...value, confirmBeforeCancelBill: checked })
          }
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <SettingsToggleRow
              id="general-sound-feedback"
              label="Counter sound feedback"
              description="Play a brief Web Audio confirmation chime on counter preference updates when audio is permitted."
              checked={value.soundFeedback}
              onCheckedChange={(checked) => {
                onChange({ ...value, soundFeedback: checked });
                if (checked) playFeedbackBeep();
              }}
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={playFeedbackBeep}
            className="h-10 shrink-0 gap-1.5 px-3 text-xs font-semibold focus-visible:ring-[#A11D20]"
          >
            <Volume2 size={14} />
            <span>Test Sound</span>
          </Button>
        </div>
      </div>
    </SettingsSectionCard>
  );
}
