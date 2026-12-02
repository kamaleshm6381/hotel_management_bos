"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { BellRing, Boxes } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNotificationStore } from "@/stores/notification.store";
import {
  SettingsFieldLabel,
  SettingsSectionCard,
  SettingsToggleRow,
} from "@/components/settings/settings-section-shell";
import type {
  DefaultMinStockBehaviorOption,
  InventoryAlertSettings,
  StockAlertDisplayOption,
} from "@/features/settings/settings.types";
import { playFeedbackBeep } from "@/features/settings/settings-storage";

type InventoryAlertsSectionProps = {
  value: InventoryAlertSettings;
  errors: Partial<Record<keyof InventoryAlertSettings, string>>;
  isDirty?: boolean;
  onChange: (next: InventoryAlertSettings) => void;
};

export function InventoryAlertsSection({
  value,
  errors,
  isDirty = false,
  onChange,
}: InventoryAlertsSectionProps) {
  const notifications = useNotificationStore((state) => state.notifications);
  const notificationsLoaded = useNotificationStore((state) => state.loaded);
  const loadNotifications = useNotificationStore(
    (state) => state.loadNotifications
  );

  useEffect(() => {
    if (!notificationsLoaded) {
      loadNotifications();
    }
  }, [notificationsLoaded, loadNotifications]);

  const unreadAlerts = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <SettingsSectionCard
      title="Inventory & Alert Settings"
      description="Configure default low-stock thresholds, warning preferences, and notification display options."
      icon={<BellRing size={17} />}
      badge={
        <Badge
          variant={unreadAlerts > 0 ? "warning" : "success"}
          className="financial-value"
        >
          {unreadAlerts} Unread {unreadAlerts === 1 ? "Alert" : "Alerts"}
        </Badge>
      }
      isDirty={isDirty}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="inv-min-stock-behavior"
            label="Stock Warning Behavior"
          />
          <Select
            value={value.defaultMinStockBehavior}
            onValueChange={(val) =>
              onChange({
                ...value,
                defaultMinStockBehavior: val as DefaultMinStockBehaviorOption,
              })
            }
          >
            <SelectTrigger
              id="inv-min-stock-behavior"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fixed">
                Use Fixed Global Default Threshold
              </SelectItem>
              <SelectItem value="category-default">
                Suggest by Ingredient Category
              </SelectItem>
              <SelectItem value="manual">
                Require Per-Ingredient Entry
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="inv-default-threshold"
            label="Default Low-Stock Threshold"
            tooltip="Suggested default minimum stock units when onboarding new kitchen raw materials."
          />
          <Input
            id="inv-default-threshold"
            type="number"
            min={0}
            max={10000}
            value={value.defaultMinStockThreshold}
            onChange={(e) =>
              onChange({
                ...value,
                defaultMinStockThreshold: Number(e.target.value),
              })
            }
            aria-invalid={Boolean(errors.defaultMinStockThreshold)}
            className="h-10 financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          />
          {errors.defaultMinStockThreshold && (
            <p className="text-xs text-red-600 dark:text-red-400">
              {errors.defaultMinStockThreshold}
            </p>
          )}
        </div>

        <div className="space-y-1.5">
          <SettingsFieldLabel
            htmlFor="inv-alert-display"
            label="Stock Alert Display"
          />
          <Select
            value={value.stockAlertDisplay}
            onValueChange={(val) =>
              onChange({
                ...value,
                stockAlertDisplay: val as StockAlertDisplayOption,
              })
            }
          >
            <SelectTrigger
              id="inv-alert-display"
              className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="badge-and-bell">
                Sidebar Badge + Header Bell
              </SelectItem>
              <SelectItem value="badge-only">Sidebar Counter Badge Only</SelectItem>
              <SelectItem value="notifications-page">
                Notifications Center Only
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-3">
        <SettingsToggleRow
          id="inv-low-stock-notif"
          label="Enable low-stock notifications"
          description="Generate amber alerts when ingredients drop to or below minimum stock thresholds."
          checked={value.enableLowStockNotifications}
          onCheckedChange={(checked) =>
            onChange({ ...value, enableLowStockNotifications: checked })
          }
        />

        <SettingsToggleRow
          id="inv-out-stock-notif"
          label="Enable out-of-stock notifications"
          description="Generate urgent red alerts when stock reaches zero units."
          checked={value.enableOutOfStockNotifications}
          onCheckedChange={(checked) =>
            onChange({ ...value, enableOutOfStockNotifications: checked })
          }
        />

        <SettingsToggleRow
          id="inv-notif-sound"
          label="Notification alert sound preference"
          description="Play a brief Web Audio alert tone when inventory warning preferences are enabled."
          checked={value.notificationSound}
          onCheckedChange={(checked) => {
            onChange({ ...value, notificationSound: checked });
            if (checked) playFeedbackBeep();
          }}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs dark:border-[#343A40] dark:bg-[#141619]">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
          <Boxes size={15} className="text-[#A11D20] dark:text-red-400" />
          <span>
            Live stock calculation &amp; movement logs continue running unchanged.
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button asChild variant="outline" size="sm" className="h-8 text-xs">
            <Link href="/notifications">View Alerts</Link>
          </Button>
          <Button asChild variant="outline" size="sm" className="h-8 text-xs">
            <Link href="/inventory">Open Inventory</Link>
          </Button>
        </div>
      </div>
    </SettingsSectionCard>
  );
}
