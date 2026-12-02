"use client";

import { useMemo } from "react";
import {
  ArrowDown,
  ArrowUp,
  Check,
  CreditCard,
  HandCoins,
  Layers,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import { toast } from "sonner";

import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  SettingsFieldLabel,
  SettingsNoticeBanner,
  SettingsSectionCard,
} from "@/components/settings/settings-section-shell";
import type {
  PaymentMethodId,
  PaymentMethodsSettings,
} from "@/features/settings/settings.types";
import { cn } from "@/lib/utils";

type PaymentMethodsSectionProps = {
  value: PaymentMethodsSettings;
  errors: Partial<Record<keyof PaymentMethodsSettings, string>>;
  isDirty?: boolean;
  onChange: (next: PaymentMethodsSettings) => void;
};

const METHOD_ICONS: Record<PaymentMethodId, React.ReactNode> = {
  cash: <HandCoins size={16} />,
  upi: <Smartphone size={16} />,
  card: <CreditCard size={16} />,
  split: <Layers size={16} />,
};

export function PaymentMethodsSection({
  value,
  errors,
  isDirty = false,
  onChange,
}: PaymentMethodsSectionProps) {
  const orderedMethods = useMemo(
    () => [...value.methods].sort((a, b) => a.order - b.order),
    [value.methods]
  );

  const enabledCount = useMemo(
    () => orderedMethods.filter((m) => m.enabled).length,
    [orderedMethods]
  );

  const toggleMethodEnabled = (id: PaymentMethodId, nextEnabled: boolean) => {
    if (!nextEnabled && enabledCount <= 1) {
      toast.error("At least one payment method must remain enabled.");
      return;
    }

    const updatedMethods = value.methods.map((m) =>
      m.id === id ? { ...m, enabled: nextEnabled } : m
    );
    let nextDefault = value.defaultMethod;
    if (!nextEnabled && value.defaultMethod === id) {
      const firstEnabled = [...updatedMethods]
        .sort((a, b) => a.order - b.order)
        .find((m) => m.enabled);
      if (firstEnabled) nextDefault = firstEnabled.id;
    }

    onChange({
      ...value,
      defaultMethod: nextDefault,
      methods: updatedMethods,
    });
  };

  const moveMethod = (id: PaymentMethodId, direction: -1 | 1) => {
    const sorted = [...value.methods].sort((a, b) => a.order - b.order);
    const index = sorted.findIndex((m) => m.id === id);
    const targetIndex = index + direction;
    if (index < 0 || targetIndex < 0 || targetIndex >= sorted.length) return;

    const copy = [...sorted];
    const [item] = copy.splice(index, 1);
    copy.splice(targetIndex, 0, item);

    onChange({
      ...value,
      methods: copy.map((m, idx) => ({ ...m, order: idx + 1 })),
    });
  };

  const upiEnabled = orderedMethods.some((m) => m.id === "upi" && m.enabled);

  return (
    <SettingsSectionCard
      title="Payment Methods"
      description="Configure accepted counter payment options, default mode, display order, and UPI counter instructions."
      icon={<CreditCard size={17} />}
      isDirty={isDirty}
    >
      <div className="space-y-2.5">
        {orderedMethods.map((method, idx) => {
          const isDefault = value.defaultMethod === method.id;
          return (
            <div
              key={method.id}
              className={cn(
                "flex flex-col gap-3 rounded-xl border p-3.5 transition-colors duration-150 motion-reduce:transition-none sm:flex-row sm:items-center sm:justify-between",
                method.enabled
                  ? isDefault
                    ? "border-[#A11D20]/60 bg-red-50/35 dark:border-red-500/45 dark:bg-red-950/20"
                    : "border-slate-200 bg-white dark:border-[#343A40] dark:bg-[#1E2226]"
                  : "border-slate-200/70 bg-slate-50/60 opacity-75 dark:border-[#343A40] dark:bg-[#141619]"
              )}
            >
              <div className="flex min-w-0 items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                  {METHOD_ICONS[method.id]}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">
                      {method.label}
                    </span>
                    {isDefault && (
                      <Badge variant="brand" className="text-[10.5px]">
                        Default
                      </Badge>
                    )}
                    <span className="text-[11px] font-medium text-slate-400 financial-value">
                      #{idx + 1}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {method.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                <Button
                  type="button"
                  variant={isDefault ? "default" : "outline"}
                  size="sm"
                  disabled={!method.enabled || isDefault}
                  onClick={() => onChange({ ...value, defaultMethod: method.id })}
                  className={cn(
                    "h-8 gap-1 px-2.5 text-xs font-semibold",
                    isDefault
                      ? "bg-[#A11D20] text-white opacity-100 dark:bg-[#B91C1C]"
                      : "focus-visible:ring-[#A11D20]"
                  )}
                >
                  {isDefault && <Check size={12} />}
                  <span>{isDefault ? "Default Mode" : "Set Default"}</span>
                </Button>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={idx === 0}
                    onClick={() => moveMethod(method.id, -1)}
                    aria-label={`Move ${method.label} up`}
                    title="Move up"
                    className="focus-visible:ring-[#A11D20]"
                  >
                    <ArrowUp size={13} />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon-sm"
                    disabled={idx === orderedMethods.length - 1}
                    onClick={() => moveMethod(method.id, 1)}
                    aria-label={`Move ${method.label} down`}
                    title="Move down"
                    className="focus-visible:ring-[#A11D20]"
                  >
                    <ArrowDown size={13} />
                  </Button>
                </div>

                <Switch
                  aria-label={`Toggle ${method.label}`}
                  checked={method.enabled}
                  onCheckedChange={(checked) =>
                    toggleMethodEnabled(method.id, checked)
                  }
                  className="ml-1 data-checked:bg-[#A11D20] data-[state=checked]:bg-[#A11D20] dark:data-checked:bg-[#B91C1C] dark:data-[state=checked]:bg-[#B91C1C]"
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* UPI Display Details */}
      <div className="space-y-4 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 dark:border-[#343A40] dark:bg-[#141619]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              UPI &amp; Counter Instructions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Public Virtual Payment Address (VPA) and cashier instructions.
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300">
            <ShieldCheck size={12} />
            No banking credentials stored
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <SettingsFieldLabel
              htmlFor="payment-upi-id"
              label="UPI ID (VPA)"
              tooltip="Public Virtual Payment Address such as yourshop@okaxis used only for display reference."
            />
            <Input
              id="payment-upi-id"
              disabled={!upiEnabled}
              value={value.upiId}
              onChange={(e) => onChange({ ...value, upiId: e.target.value })}
              placeholder="e.g. everykadai@okaxis"
              aria-invalid={Boolean(errors.upiId)}
              className="h-10 bg-white focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#1E2226]"
            />
            {errors.upiId && (
              <p className="text-xs text-red-600 dark:text-red-400">
                {errors.upiId}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <SettingsFieldLabel
              htmlFor="payment-upi-name"
              label="UPI Display Name"
            />
            <Input
              id="payment-upi-name"
              disabled={!upiEnabled}
              value={value.upiDisplayName}
              onChange={(e) =>
                onChange({ ...value, upiDisplayName: e.target.value })
              }
              placeholder="e.g. EveryKadai Restaurant"
              className="h-10 bg-white focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#1E2226]"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <SettingsFieldLabel
              htmlFor="payment-instructions"
              label="Optional Counter Payment Instructions"
            />
            <Input
              id="payment-instructions"
              value={value.paymentInstructions}
              onChange={(e) =>
                onChange({ ...value, paymentInstructions: e.target.value })
              }
              placeholder="e.g. Confirm UPI payment SMS before closing the bill."
              className="h-10 bg-white focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#1E2226]"
            />
          </div>
        </div>
      </div>

      <SettingsNoticeBanner
        tone="info"
        title="Existing Checkout Workflows Preserved"
        description="Counter payment dialogs and settlement records continue supporting Cash, UPI, Card, and Split flows cleanly."
      />
    </SettingsSectionCard>
  );
}
