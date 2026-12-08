"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertCircle,
  BellRing,
  Building2,
  CheckCircle2,
  CreditCard,
  Database,
  FileText,
  Info,
  Loader2,
  Palette,
  Percent,
  Printer,
  RotateCcw,
  Save,
  Search,
  Settings,
  Shield,
  Sliders,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TooltipProvider } from "@/components/ui/tooltip";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { usePermission } from "@/hooks/use-permission";
import { useSettingsStore } from "@/stores/settings.store";
import {
  DEFAULT_POS_SETTINGS,
  type PosSettingsConfig,
  type SettingsSectionId,
} from "@/features/settings/settings.types";
import {
  filterSettingsSearch,
  type SettingsSearchEntry,
} from "@/features/settings/settings-search";
import {
  normalizePosSettings,
  validatePosSettings,
} from "@/features/settings/settings-validation";
import { playFeedbackBeep } from "@/features/settings/settings-storage";
import { GeneralSettingsSection } from "@/components/settings/sections/general-settings-section";
import { RestaurantProfileSection } from "@/components/settings/sections/restaurant-profile-section";
import { BillingInvoiceSection } from "@/components/settings/sections/billing-invoice-section";
import { TaxGstSection } from "@/components/settings/sections/tax-gst-section";
import { PaymentMethodsSection } from "@/components/settings/sections/payment-methods-section";
import { ReceiptPrintingSection } from "@/components/settings/sections/receipt-printing-section";
import { InventoryAlertsSection } from "@/components/settings/sections/inventory-alerts-section";
import { AppearanceDisplaySection } from "@/components/settings/sections/appearance-display-section";
import { DataManagementSection } from "@/components/settings/sections/data-management-section";
import { SecurityAccessSection } from "@/components/settings/sections/security-access-section";
import { AboutSystemSection } from "@/components/settings/sections/about-system-section";
import { cn } from "@/lib/utils";

type SettingsNavItem = {
  id: SettingsSectionId;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  editableDraft?: boolean;
};

const SETTINGS_NAV_ITEMS: SettingsNavItem[] = [
  {
    id: "general",
    label: "General",
    shortDesc: "Region, startup & prompts",
    icon: Sliders,
    editableDraft: true,
  },
  {
    id: "restaurant-profile",
    label: "Restaurant Profile",
    shortDesc: "Name, logo, GSTIN & preview",
    icon: Building2,
    editableDraft: true,
  },
  {
    id: "billing-invoice",
    label: "Billing & Invoice",
    shortDesc: "Prefix, notes & layout",
    icon: FileText,
    editableDraft: true,
  },
  {
    id: "tax-gst",
    label: "Tax & GST",
    shortDesc: "GST profile & tax mode",
    icon: Percent,
    editableDraft: true,
  },
  {
    id: "payment-methods",
    label: "Payment Methods",
    shortDesc: "Cash, UPI, Card & Split",
    icon: CreditCard,
    editableDraft: true,
  },
  {
    id: "receipt-printing",
    label: "Receipt & Printing",
    shortDesc: "Roll size, copies & preview",
    icon: Printer,
    editableDraft: true,
  },
  {
    id: "inventory-alerts",
    label: "Inventory & Alerts",
    shortDesc: "Thresholds & warnings",
    icon: BellRing,
    editableDraft: true,
  },
  {
    id: "appearance-display",
    label: "Appearance & Display",
    shortDesc: "Theme, zoom & density",
    icon: Palette,
  },
  {
    id: "data-management",
    label: "Data Management",
    shortDesc: "Backup, import & reset",
    icon: Database,
  },
  {
    id: "security-access",
    label: "Security & Access",
    shortDesc: "Session & role overview",
    icon: Shield,
  },
  {
    id: "about",
    label: "About & System Info",
    shortDesc: "Platform & version",
    icon: Info,
  },
];

type SaveWorkflowStatus = "idle" | "saving" | "saved" | "error";

const emptySubscribe = () => () => {};

export function SettingsWorkspace() {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const settings = useSettingsStore((state) => state.settings);
  const loaded = useSettingsStore((state) => state.loaded);
  const loadSettings = useSettingsStore((state) => state.loadSettings);
  const saveAllSettings = useSettingsStore((state) => state.saveAllSettings);
  const updateSection = useSettingsStore((state) => state.updateSection);
  const resetAllSettings = useSettingsStore((state) => state.resetAllSettings);
  const setLastExportAt = useSettingsStore((state) => state.setLastExportAt);

  const [storeEpoch, setStoreEpoch] = useState(0);

  useEffect(() => {
    if (!loaded) {
      loadSettings();
    }
  }, [loaded, loadSettings]);

  return (
    <TooltipProvider>
      {isClient && loaded ? (
        <SettingsWorkspaceInner
          key={`workspace-${storeEpoch}`}
          savedSettings={settings}
          saveAllSettings={saveAllSettings}
          updateSection={updateSection}
          resetAllSettings={resetAllSettings}
          setLastExportAt={setLastExportAt}
          onReloadWorkspace={() => setStoreEpoch((prev) => prev + 1)}
        />
      ) : (
        <div className="space-y-4 sm:space-y-5">
          <PageHeader
            title="Settings"
            description="Manage restaurant profile, billing preferences, appearance, and system configuration."
            icon={<Settings size={19} />}
            className="pb-3.5"
          />
          <div className="stat-card-erp h-72 animate-pulse rounded-xl p-5" />
        </div>
      )}
    </TooltipProvider>
  );
}

type SettingsWorkspaceInnerProps = {
  savedSettings: PosSettingsConfig;
  saveAllSettings: (next: PosSettingsConfig) => boolean;
  updateSection: <K extends Exclude<keyof PosSettingsConfig, "version">>(
    section: K,
    nextValue: PosSettingsConfig[K]
  ) => boolean;
  resetAllSettings: () => boolean;
  setLastExportAt: (isoTimestamp: string) => void;
  onReloadWorkspace: () => void;
};

function SettingsWorkspaceInner({
  savedSettings,
  saveAllSettings,
  updateSection,
  resetAllSettings,
  setLastExportAt,
  onReloadWorkspace,
}: SettingsWorkspaceInnerProps) {
  const canEditSettings = usePermission("settings.edit");
  const [activeSection, setActiveSection] =
    useState<SettingsSectionId>("general");
  const [draft, setDraft] = useState<PosSettingsConfig>(savedSettings);
  const [searchQuery, setSearchQuery] = useState("");
  const [saveStatus, setSaveStatus] = useState<SaveWorkflowStatus>("idle");
  const [restoreConfirmOpen, setRestoreConfirmOpen] = useState(false);

  const validation = useMemo(() => validatePosSettings(draft), [draft]);

  const dirtySections = useMemo(() => {
    const map = new Set<SettingsSectionId>();
    if (JSON.stringify(draft.general) !== JSON.stringify(savedSettings.general)) {
      map.add("general");
    }
    if (
      JSON.stringify(draft.restaurantProfile) !==
      JSON.stringify(savedSettings.restaurantProfile)
    ) {
      map.add("restaurant-profile");
    }
    if (
      JSON.stringify(draft.billingInvoice) !==
      JSON.stringify(savedSettings.billingInvoice)
    ) {
      map.add("billing-invoice");
    }
    if (JSON.stringify(draft.taxGst) !== JSON.stringify(savedSettings.taxGst)) {
      map.add("tax-gst");
    }
    if (
      JSON.stringify(draft.paymentMethods) !==
      JSON.stringify(savedSettings.paymentMethods)
    ) {
      map.add("payment-methods");
    }
    if (
      JSON.stringify(draft.receiptPrinting) !==
      JSON.stringify(savedSettings.receiptPrinting)
    ) {
      map.add("receipt-printing");
    }
    if (
      JSON.stringify(draft.inventoryAlerts) !==
      JSON.stringify(savedSettings.inventoryAlerts)
    ) {
      map.add("inventory-alerts");
    }
    return map;
  }, [draft, savedSettings]);

  const isDirty = dirtySections.size > 0;

  const searchResults = useMemo(
    () => filterSettingsSearch(searchQuery),
    [searchQuery]
  );

  const matchingSectionIds = useMemo(() => {
    if (!searchQuery.trim()) return null;
    const matched = new Set<SettingsSectionId>(
      searchResults.map((entry) => entry.sectionId)
    );
    const q = searchQuery.trim().toLowerCase();
    for (const item of SETTINGS_NAV_ITEMS) {
      if (
        item.label.toLowerCase().includes(q) ||
        item.shortDesc.toLowerCase().includes(q)
      ) {
        matched.add(item.id);
      }
    }
    return matched;
  }, [searchQuery, searchResults]);

  const displayedNavItems = useMemo(() => {
    if (!matchingSectionIds) return SETTINGS_NAV_ITEMS;
    return SETTINGS_NAV_ITEMS.filter((item) => matchingSectionIds.has(item.id));
  }, [matchingSectionIds]);

  const activeNav =
    SETTINGS_NAV_ITEMS.find((item) => item.id === activeSection) ??
    SETTINGS_NAV_ITEMS[0];

  const handleSelectSearchEntry = (entry: SettingsSearchEntry) => {
    setActiveSection(entry.sectionId);
    setSaveStatus((curr) => (curr === "saved" ? "idle" : curr));
    if (entry.targetElementId) {
      setTimeout(() => {
        const target = document.getElementById(entry.targetElementId!);
        if (target) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
          target.focus({ preventScroll: true });
        }
      }, 60);
    }
  };

  const handleSaveAll = () => {
    if (saveStatus === "saving" || !isDirty) return;

    if (validation.hasAnyErrors) {
      setSaveStatus("error");
      const firstErrorSection = Array.from(validation.errorSections)[0];
      if (firstErrorSection) {
        setActiveSection(firstErrorSection);
      }
      toast.error("Cannot save settings yet", {
        description: "Please fix highlighted validation errors first.",
      });
      return;
    }

    setSaveStatus("saving");
    const normalized = normalizePosSettings({
      ...draft,
      appearance: savedSettings.appearance,
      dataMetadata: savedSettings.dataMetadata,
    });

    const ok = saveAllSettings(normalized);
    if (ok) {
      setDraft(normalized);
      setSaveStatus("saved");
      if (normalized.general.soundFeedback) {
        playFeedbackBeep();
      }
      toast.success("Settings saved successfully");
    } else {
      setSaveStatus("error");
      toast.error("Save failed", {
        description: "Browser storage rejected the update. Check storage quota.",
      });
    }
  };

  const handleDiscardChanges = () => {
    setDraft(savedSettings);
    setSaveStatus("idle");
    toast.info("Unsaved edits discarded");
  };

  const handleConfirmRestoreDefaults = (scope: "current" | "all") => {
    if (scope === "all") {
      if (resetAllSettings()) {
        onReloadWorkspace();
        toast.success("All configurable settings restored to defaults");
      } else {
        setSaveStatus("error");
        toast.error("Could not restore default settings.");
      }
      setRestoreConfirmOpen(false);
      return;
    }

    // Current active section reset inside draft + save immediately
    const sectionKeyMap: Partial<
      Record<SettingsSectionId, Exclude<keyof PosSettingsConfig, "version">>
    > = {
      general: "general",
      "restaurant-profile": "restaurantProfile",
      "billing-invoice": "billingInvoice",
      "tax-gst": "taxGst",
      "payment-methods": "paymentMethods",
      "receipt-printing": "receiptPrinting",
      "inventory-alerts": "inventoryAlerts",
    };

    const key = sectionKeyMap[activeSection];
    if (key) {
      const defaultVal = DEFAULT_POS_SETTINGS[key];
      const nextDraft: PosSettingsConfig = { ...draft, [key]: defaultVal };
      if (updateSection(key, defaultVal)) {
        setDraft(nextDraft);
        setSaveStatus("saved");
        toast.success(`${activeNav.label} restored to defaults`);
      } else {
        setSaveStatus("error");
        toast.error(`Failed to restore ${activeNav.label} defaults.`);
      }
    }
    setRestoreConfirmOpen(false);
  };

  const updateDraftSection = <K extends keyof PosSettingsConfig>(
    key: K,
    nextValue: PosSettingsConfig[K]
  ) => {
    setSaveStatus((curr) => (curr === "saved" || curr === "error" ? "idle" : curr));
    setDraft((prev) => ({ ...prev, [key]: nextValue }));
  };

  const handleNavKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    const nextIdx =
      event.key === "ArrowDown"
        ? (index + 1) % displayedNavItems.length
        : (index - 1 + displayedNavItems.length) % displayedNavItems.length;
    const nextItem = displayedNavItems[nextIdx];
    if (nextItem) {
      setActiveSection(nextItem.id);
      requestAnimationFrame(() => {
        document.getElementById(`settings-nav-${nextItem.id}`)?.focus();
      });
    }
  };

  const renderSection = () => {
    switch (activeSection) {
      case "general":
        return (
          <GeneralSettingsSection
            value={draft.general}
            isDirty={dirtySections.has("general")}
            onChange={(next) => updateDraftSection("general", next)}
          />
        );
      case "restaurant-profile":
        return (
          <RestaurantProfileSection
            value={draft.restaurantProfile}
            errors={validation.restaurantProfile}
            isDirty={dirtySections.has("restaurant-profile")}
            onChange={(next) => updateDraftSection("restaurantProfile", next)}
          />
        );
      case "billing-invoice":
        return (
          <BillingInvoiceSection
            value={draft.billingInvoice}
            errors={validation.billingInvoice}
            profile={draft.restaurantProfile}
            isDirty={dirtySections.has("billing-invoice")}
            onChange={(next) => updateDraftSection("billingInvoice", next)}
          />
        );
      case "tax-gst":
        return (
          <TaxGstSection
            value={draft.taxGst}
            isDirty={dirtySections.has("tax-gst")}
            onChange={(next) => updateDraftSection("taxGst", next)}
          />
        );
      case "payment-methods":
        return (
          <PaymentMethodsSection
            value={draft.paymentMethods}
            errors={validation.paymentMethods}
            isDirty={dirtySections.has("payment-methods")}
            onChange={(next) => updateDraftSection("paymentMethods", next)}
          />
        );
      case "receipt-printing":
        return (
          <ReceiptPrintingSection
            value={draft.receiptPrinting}
            profile={draft.restaurantProfile}
            billingInvoice={draft.billingInvoice}
            isDirty={dirtySections.has("receipt-printing")}
            onChange={(next) => updateDraftSection("receiptPrinting", next)}
          />
        );
      case "inventory-alerts":
        return (
          <InventoryAlertsSection
            value={draft.inventoryAlerts}
            errors={validation.inventoryAlerts}
            isDirty={dirtySections.has("inventory-alerts")}
            onChange={(next) => updateDraftSection("inventoryAlerts", next)}
          />
        );
      case "appearance-display":
        return (
          <AppearanceDisplaySection
            value={savedSettings.appearance}
            onImmediateUpdate={(next) => {
              const ok = updateSection("appearance", next);
              if (ok) {
                setDraft((prev) => ({ ...prev, appearance: next }));
              }
              return ok;
            }}
          />
        );
      case "data-management":
        return (
          <DataManagementSection
            settings={savedSettings}
            onExportRecorded={(iso) => {
              setLastExportAt(iso);
              setDraft((prev) => ({
                ...prev,
                dataMetadata: { ...prev.dataMetadata, lastExportAt: iso },
              }));
            }}
            onSettingsReloaded={onReloadWorkspace}
          />
        );
      case "security-access":
        return <SecurityAccessSection />;
      case "about":
        return <AboutSystemSection />;
    }
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Page Header + Settings Search */}
      <PageHeader
        title="Settings"
        description="Manage restaurant profile, billing preferences, appearance, and system configuration."
        icon={<Settings size={19} />}
        className="pb-3.5"
        actions={
          <div className="group relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-150 group-focus-within:text-[#A11D20] motion-reduce:transition-none dark:group-focus-within:text-red-400" />
            <Input
              id="settings-global-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search settings..."
              aria-label="Search settings"
              className="h-9 bg-white pl-9 pr-9 text-sm focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15 dark:bg-[#141619]"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear settings search"
                title="Clear settings search"
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:hover:bg-[#252A30] dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        }
      />

      {/* Search Matches Quick Jump Bar */}
      {searchQuery.trim() !== "" && (
        <div className="stat-card-erp space-y-2.5 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700 dark:text-slate-200">
              {searchResults.length > 0 ? (
                <>
                  Matching settings for{" "}
                  <span className="font-bold text-[#A11D20] dark:text-red-400">
                    &ldquo;{searchQuery.trim()}&rdquo;
                  </span>{" "}
                  ({searchResults.length})
                </>
              ) : (
                <>
                  No settings match{" "}
                  <span className="font-bold text-[#A11D20] dark:text-red-400">
                    &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                </>
              )}
            </span>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSearchQuery("")}
              className="h-7 px-2 text-xs font-semibold text-[#A11D20] hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              Clear Search
            </Button>
          </div>

          {searchResults.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {searchResults.slice(0, 8).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleSelectSearchEntry(entry)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                    activeSection === entry.sectionId
                      ? "border-[#A11D20] bg-red-50/70 text-[#A11D20] dark:border-red-500/60 dark:bg-red-950/35 dark:text-red-300"
                      : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50/40 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200"
                  )}
                >
                  <span className="font-semibold">{entry.title}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {entry.sectionLabel}
                  </Badge>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Try keywords like GST, invoice, printer, currency, theme, zoom, payment, or inventory alerts.
            </p>
          )}
        </div>
      )}

      {/* Mobile Category Selector */}
      <div className="stat-card-erp flex flex-col gap-2 p-3 md:hidden">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Settings Category
          </span>
          <span className="text-slate-500 dark:text-slate-400">
            {activeNav.shortDesc}
          </span>
        </div>
        <Select
          value={activeSection}
          onValueChange={(val) => setActiveSection(val as SettingsSectionId)}
        >
          <SelectTrigger
            aria-label="Select settings category"
            className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SETTINGS_NAV_ITEMS.map((item, index) => (
              <SelectItem key={item.id} value={item.id}>
                {index + 1}. {item.label}
                {dirtySections.has(item.id) ? " (Modified)" : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Main Two-Column Settings Workspace */}
      <div className="flex flex-col gap-4 md:flex-row md:items-start lg:gap-5">
        {/* Sticky Left Configuration Navigation */}
        <nav
          aria-label="Settings Categories"
          className="stat-card-erp erp-scroll hidden w-52 shrink-0 p-2 md:sticky md:top-4 md:block md:max-h-[calc(100dvh-8.5rem)] md:overflow-y-auto lg:w-60"
        >
          <div className="px-2.5 pt-1 pb-2">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Configuration ({SETTINGS_NAV_ITEMS.length})
            </p>
          </div>
          <div className="space-y-1">
            {(displayedNavItems.length > 0
              ? displayedNavItems
              : SETTINGS_NAV_ITEMS
            ).map((item, index) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              const sectionDirty = dirtySections.has(item.id);
              const sectionError = validation.errorSections.has(
                item.id as
                  | "restaurant-profile"
                  | "billing-invoice"
                  | "payment-methods"
                  | "inventory-alerts"
              );

              return (
                <button
                  key={item.id}
                  id={`settings-nav-${item.id}`}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  onKeyDown={(e) => handleNavKeyDown(e, index)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                    isActive
                      ? "bg-[#A11D20] text-white shadow-xs dark:bg-[#B91C1C]"
                      : "text-slate-700 hover:bg-slate-100/85 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#252A30] dark:hover:text-white"
                  )}
                >
                  <Icon
                    size={16}
                    className={cn(
                      "shrink-0 transition-colors duration-150",
                      isActive
                        ? "text-white"
                        : "text-slate-400 group-hover:text-[#A11D20] dark:text-slate-500 dark:group-hover:text-red-400"
                    )}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold leading-tight">
                      {item.label}
                    </p>
                    <p
                      className={cn(
                        "mt-0.5 truncate text-[10.5px] leading-tight",
                        isActive
                          ? "text-white/80"
                          : "text-slate-400 dark:text-slate-500"
                      )}
                    >
                      {item.shortDesc}
                    </p>
                  </div>

                  {sectionError ? (
                    <span
                      title="Validation error in this section"
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        isActive ? "bg-white" : "bg-red-500"
                      )}
                    />
                  ) : sectionDirty ? (
                    <span
                      title="Unsaved changes in this section"
                      className={cn(
                        "h-2 w-2 shrink-0 rounded-full",
                        isActive ? "bg-amber-200" : "bg-amber-500"
                      )}
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Main Content Area + Sticky Bottom Save Bar */}
        <div className="min-w-0 flex-1 space-y-4">
          {renderSection()}

          {/* Sticky Bottom Save Bar */}
          <div className="sticky bottom-3 z-20 flex flex-col gap-3 rounded-xl border border-slate-200/95 bg-white/95 px-4 py-3 shadow-lg backdrop-blur-xs sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#1E2226]/95">
            {/* Save State Indicator */}
            <div className="flex items-center gap-2 text-xs">
              {saveStatus === "saving" ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-200">
                  <Loader2 size={14} className="animate-spin text-[#A11D20]" />
                  <span>Saving changes...</span>
                </span>
              ) : saveStatus === "error" || (isDirty && validation.hasAnyErrors) ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-red-600 dark:text-red-400">
                  <AlertCircle size={14} />
                  <span>
                    {validation.hasAnyErrors
                      ? "Save blocked — fix highlighted fields before saving"
                      : "Save failed — unable to persist settings"}
                  </span>
                </span>
              ) : isDirty ? (
                <span className="inline-flex items-center gap-2 font-semibold text-amber-700 dark:text-amber-300">
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                  <span>
                    Unsaved changes ({dirtySections.size}{" "}
                    {dirtySections.size === 1 ? "section" : "sections"})
                  </span>
                </span>
              ) : saveStatus === "saved" ? (
                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-400">
                  <CheckCircle2 size={14} />
                  <span>Saved successfully</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <CheckCircle2 size={14} className="text-slate-400" />
                  <span>No changes</span>
                </span>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center justify-end gap-2">
              {isDirty && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={saveStatus === "saving"}
                  onClick={handleDiscardChanges}
                  className="h-9 px-3 text-xs font-semibold text-slate-600 hover:text-slate-900 focus-visible:ring-[#A11D20] dark:text-slate-300 dark:hover:text-white"
                >
                  Discard
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!canEditSettings || saveStatus === "saving"}
                onClick={() => setRestoreConfirmOpen(true)}
                className="h-9 gap-1.5 px-3 text-xs font-semibold focus-visible:ring-[#A11D20]"
              >
                <RotateCcw size={13} />
                <span>Restore Defaults</span>
              </Button>

              <Button
                type="button"
                size="sm"
                disabled={!canEditSettings || !isDirty || saveStatus === "saving"}
                onClick={handleSaveAll}
                className="h-9 gap-1.5 bg-[#A11D20] px-4 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#7A1216] focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
              >
                {saveStatus === "saving" ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Save size={14} />
                )}
                <span>
                  {saveStatus === "saving" ? "Saving..." : "Save Changes"}
                </span>
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Restore Defaults Confirmation Modal (Fixed Width & Stable Header/Footer) */}
      <AlertDialog
        open={restoreConfirmOpen}
        onOpenChange={setRestoreConfirmOpen}
      >
        <AlertDialogContent className="flex max-h-[85dvh] w-[460px] max-w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(460px,calc(100vw-2rem))]">
          <AlertDialogHeader className="shrink-0 border-b border-slate-200 px-5 pt-4 pb-3.5 text-left dark:border-[#343A40]">
            <AlertDialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <RotateCcw
                size={16}
                className="shrink-0 text-[#A11D20] dark:text-red-400"
              />
              <span>Restore Default Settings</span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              Confirm whether to reset only the active section or all configurable settings preferences.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="erp-scroll min-h-0 flex-1 space-y-2.5 overflow-y-auto px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
            <p className="leading-relaxed">
              This resets saved preferences in{" "}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-[#252A30]">
                everykadai-pos-settings
              </code>{" "}
              without affecting bills, menu items, or inventory records.
            </p>
            {activeNav.editableDraft && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#343A40] dark:bg-[#141619]">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Current Category: {activeNav.label}
                </p>
                <p className="mt-0.5 text-slate-500 dark:text-slate-400">
                  You can restore defaults just for {activeNav.label}, or reset all configurable settings across categories.
                </p>
              </div>
            )}
          </div>

          <AlertDialogFooter className="shrink-0 flex-wrap justify-end gap-2 border-t border-slate-200 bg-slate-50/75 px-5 py-3 dark:border-[#343A40] dark:bg-[#191C20]">
            <AlertDialogCancel className="h-9 px-3.5 text-xs font-semibold focus-visible:ring-[#A11D20]">
              Cancel
            </AlertDialogCancel>
            {activeNav.editableDraft && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleConfirmRestoreDefaults("current")}
                className="h-9 px-3.5 text-xs font-semibold focus-visible:ring-[#A11D20]"
              >
                Reset {activeNav.label}
              </Button>
            )}
            <AlertDialogAction
              onClick={() => handleConfirmRestoreDefaults("all")}
              className="h-9 bg-[#A11D20] px-4 text-xs font-semibold text-white hover:bg-[#7A1216] focus-visible:ring-[#A11D20] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
            >
              Restore All Defaults
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
