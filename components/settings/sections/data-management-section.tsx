"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  ArchiveRestore,
  Database,
  Download,
  HardDrive,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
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
import {
  SettingsNoticeBanner,
  SettingsSectionCard,
} from "@/components/settings/settings-section-shell";
import type { PosSettingsConfig } from "@/features/settings/settings.types";
import {
  applyImportedWorkspacePayload,
  buildWorkspaceExportPayload,
  clearWorkspaceDemoRecords,
  getLocalStorageStatsSnapshot,
  parseAndValidateBackupJson,
  type ExportBackupPayload,
} from "@/features/settings/settings-storage";
import { useBillingStore } from "@/stores/billing.store";
import { useMenuStore } from "@/stores/menu.store";
import { useInventoryStore } from "@/stores/inventory.store";
import { useNotificationStore } from "@/stores/notification.store";
import { useSettingsStore } from "@/stores/settings.store";

const emptySubscribe = () => () => {};

type ConfirmDialogMode =
  | "reset-settings"
  | "reset-workspace"
  | "import-data"
  | null;

type DataManagementSectionProps = {
  settings: PosSettingsConfig;
  onExportRecorded: (iso: string) => void;
  onSettingsReloaded?: () => void;
};

export function DataManagementSection({
  settings,
  onExportRecorded,
  onSettingsReloaded,
}: DataManagementSectionProps) {
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [confirmMode, setConfirmMode] = useState<ConfirmDialogMode>(null);
  const [pendingImport, setPendingImport] =
    useState<ExportBackupPayload | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadBills = useBillingStore((state) => state.loadBills);
  const loadMenu = useMenuStore((state) => state.loadMenu);
  const loadInventory = useInventoryStore((state) => state.loadInventory);
  const loadNotifications = useNotificationStore(
    (state) => state.loadNotifications
  );
  const loadSettings = useSettingsStore((state) => state.loadSettings);
  const resetAllSettings = useSettingsStore((state) => state.resetAllSettings);

  const stats = isClient
    ? getLocalStorageStatsSnapshot()
    : {
        billsCount: 0,
        menuItemsCount: 0,
        inventoryCount: 0,
        movementsCount: 0,
        notificationsCount: 0,
        estimatedKb: 0,
      };
  void refreshTick;

  const handleExport = () => {
    if (isProcessing) return;
    setIsProcessing(true);
    try {
      const payload = buildWorkspaceExportPayload(settings);
      const jsonString = JSON.stringify(payload, null, 2);
      const blob = new Blob([jsonString], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const dateStamp = payload.exportedAt.slice(0, 10);

      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `everykadai-pos-backup-${dateStamp}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      onExportRecorded(payload.exportedAt);
      setRefreshTick((t) => t + 1);
      toast.success("Application backup JSON exported");
    } catch {
      toast.error("Could not export local browser data.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleImportFilePicked = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      const validated = parseAndValidateBackupJson(text);
      setPendingImport(validated);
      setConfirmMode("import-data");
    } catch (err) {
      toast.error("Import validation failed", {
        description:
          err instanceof Error
            ? err.message
            : "Selected file is not a valid EveryKadai backup.",
      });
    }
  };

  const reloadAllStores = () => {
    loadBills();
    loadMenu();
    loadInventory();
    loadNotifications();
    loadSettings();
    setRefreshTick((t) => t + 1);
  };

  const handleConfirmAction = () => {
    if (isProcessing) return;
    setIsProcessing(true);

    try {
      if (confirmMode === "import-data" && pendingImport) {
        applyImportedWorkspacePayload(pendingImport);
        reloadAllStores();
        onSettingsReloaded?.();
        setPendingImport(null);
        toast.success("Backup restored successfully");
      } else if (confirmMode === "reset-settings") {
        resetAllSettings();
        onSettingsReloaded?.();
        setRefreshTick((t) => t + 1);
        toast.success("Settings restored to defaults");
      } else if (confirmMode === "reset-workspace") {
        clearWorkspaceDemoRecords();
        reloadAllStores();
        toast.success("Workspace demo records re-seeded to initial defaults");
      }
      setConfirmMode(null);
    } catch {
      toast.error("Operation failed. Existing browser data was preserved.");
    } finally {
      setIsProcessing(false);
    }
  };

  const formattedLastExport = settings.dataMetadata.lastExportAt
    ? new Date(settings.dataMetadata.lastExportAt).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      })
    : "Never exported in this browser";

  return (
    <>
      <SettingsSectionCard
        title="Data Management"
        description="Inspect browser localStorage datasets, download local JSON backups, restore validated snapshots, or run confirmed resets."
        icon={<Database size={17} />}
        badge={
          <Badge variant="secondary" className="financial-value">
            Local Browser Only
          </Badge>
        }
      >
        <SettingsNoticeBanner
          tone="info"
          title="Storage Mode: Local Browser Storage (No Cloud Sync)"
          description="Bills, menu items, stock logs, alerts, and preferences stay strictly on this browser via localStorage. Use Export Backup to create an offline JSON copy before resetting or clearing browser storage."
        />

        {/* Storage Metrics Grid */}
        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 text-xs sm:grid-cols-3 lg:grid-cols-6 dark:border-[#343A40] dark:bg-[#141619]">
          <div className="rounded-lg border border-slate-200/75 bg-white p-3 dark:border-[#343A40] dark:bg-[#1E2226]">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Bills
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 financial-value dark:text-white">
              {stats.billsCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/75 bg-white p-3 dark:border-[#343A40] dark:bg-[#1E2226]">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Menu Items
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 financial-value dark:text-white">
              {stats.menuItemsCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/75 bg-white p-3 dark:border-[#343A40] dark:bg-[#1E2226]">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Ingredients
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 financial-value dark:text-white">
              {stats.inventoryCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/75 bg-white p-3 dark:border-[#343A40] dark:bg-[#1E2226]">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Stock Logs
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 financial-value dark:text-white">
              {stats.movementsCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/75 bg-white p-3 dark:border-[#343A40] dark:bg-[#1E2226]">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Alerts
            </p>
            <p className="mt-1 text-lg font-bold text-slate-900 financial-value dark:text-white">
              {stats.notificationsCount}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200/75 bg-white p-3 dark:border-[#343A40] dark:bg-[#1E2226]">
            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-slate-400">
              Local Size
            </p>
            <p className="mt-1 text-lg font-bold text-[#A11D20] financial-value dark:text-red-400">
              ~{stats.estimatedKb} KB
            </p>
          </div>
        </div>

        {/* SAFE ZONE: Export & Restore Backup */}
        <div className="space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
            <ShieldCheck size={14} />
            <span>Safe Backup &amp; Export Operations</span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-white p-4 dark:border-[#343A40] dark:bg-[#1E2226]">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <HardDrive
                    size={16}
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Export &amp; Backup Data
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Downloads a local JSON snapshot containing bills, menu dishes, inventory items, stock movements, notifications, and settings.
                </p>
                <p className="pt-1 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                  Last Local Backup:{" "}
                  <span className="font-semibold financial-value">
                    {formattedLastExport}
                  </span>
                </p>
              </div>

              <Button
                type="button"
                onClick={handleExport}
                disabled={isProcessing}
                className="h-9 w-full gap-1.5 bg-[#A11D20] text-xs font-semibold text-white hover:bg-[#7A1216] focus-visible:ring-[#A11D20] sm:w-auto dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
              >
                <Download size={14} />
                <span>Export Backup (.json)</span>
              </Button>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200/90 bg-white p-4 dark:border-[#343A40] dark:bg-[#1E2226]">
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <ArchiveRestore
                    size={16}
                    className="text-[#A11D20] dark:text-red-400"
                  />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Import &amp; Restore Backup
                  </h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Select a previously exported EveryKadai JSON snapshot. File contents are validated and previewed before replacing local records.
                </p>
              </div>

              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportFilePicked}
                  className="hidden"
                  aria-label="Select EveryKadai backup JSON file"
                />
                <Button
                  type="button"
                  variant="outline"
                  disabled={isProcessing}
                  onClick={() => fileInputRef.current?.click()}
                  className="h-9 w-full gap-1.5 text-xs font-semibold focus-visible:ring-[#A11D20] sm:w-auto"
                >
                  <Upload size={14} />
                  <span>Select Backup File</span>
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* DESTRUCTIVE ZONE */}
        <div className="space-y-3 rounded-xl border border-red-200/90 bg-red-50/45 p-4 dark:border-red-900/50 dark:bg-red-950/20">
          <div className="flex items-start gap-2.5">
            <AlertTriangle
              size={16}
              className="mt-0.5 shrink-0 text-red-600 dark:text-red-400"
            />
            <div>
              <h3 className="text-sm font-bold text-red-900 dark:text-red-200">
                Destructive Reset Actions
              </h3>
              <p className="mt-0.5 text-xs leading-relaxed text-red-800/85 dark:text-red-300/85">
                These actions overwrite local browser storage and require explicit confirmation.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmMode("reset-settings")}
              className="h-9 gap-1.5 border-red-200 bg-white px-3.5 text-xs font-semibold text-red-700 hover:bg-red-50 focus-visible:ring-[#A11D20] dark:border-red-900/60 dark:bg-[#1E2226] dark:text-red-300 dark:hover:bg-red-950/50"
            >
              <RotateCcw size={13} />
              <span>Restore Default Settings</span>
            </Button>

            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={() => setConfirmMode("reset-workspace")}
              className="h-9 gap-1.5 px-3.5 text-xs font-semibold focus-visible:ring-red-600"
            >
              <Trash2 size={13} />
              <span>Clear &amp; Re-seed Demo Data</span>
            </Button>
          </div>
        </div>
      </SettingsSectionCard>

      {/* Fixed-Width Confirmation Modal */}
      <AlertDialog
        open={confirmMode !== null}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmMode(null);
            setPendingImport(null);
          }
        }}
      >
        <AlertDialogContent className="flex max-h-[85dvh] w-[480px] max-w-[calc(100vw-2rem)] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(480px,calc(100vw-2rem))]">
          <AlertDialogHeader className="shrink-0 border-b border-slate-200 px-5 pt-4 pb-3.5 text-left dark:border-[#343A40]">
            <AlertDialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <AlertTriangle
                size={17}
                className="shrink-0 text-[#A11D20] dark:text-red-400"
              />
              <span>
                {confirmMode === "import-data"
                  ? "Confirm Backup Restore"
                  : confirmMode === "reset-settings"
                  ? "Restore Default Settings?"
                  : "Clear & Re-seed Demo Data?"}
              </span>
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              {confirmMode === "import-data"
                ? "Review the validated snapshot summary before updating browser localStorage."
                : confirmMode === "reset-settings"
                ? "Resets configurable POS Settings preferences back to factory defaults."
                : "Clears modified bills, menu dishes, inventory items, stock movements, and notifications back to initial demo defaults."}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="erp-scroll min-h-0 flex-1 overflow-y-auto px-5 py-4 text-xs text-slate-600 dark:text-slate-300">
            {confirmMode === "import-data" && pendingImport ? (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-[#343A40] dark:bg-[#141619]">
                <p className="font-semibold text-slate-900 dark:text-white">
                  Backup Exported:{" "}
                  <span className="financial-value">
                    {new Date(pendingImport.exportedAt).toLocaleString("en-IN")}
                  </span>
                </p>
                <ul className="list-disc space-y-1 pl-4 financial-value">
                  <li>Bills: {pendingImport.datasets.bills.length} records</li>
                  <li>
                    Menu Dishes: {pendingImport.datasets.menuItems.length} items
                  </li>
                  <li>
                    Inventory Items:{" "}
                    {pendingImport.datasets.inventoryItems.length} ingredients
                  </li>
                  <li>
                    Stock Movements:{" "}
                    {pendingImport.datasets.inventoryHistory.length} logs
                  </li>
                  <li>
                    Notifications: {pendingImport.datasets.notifications.length}{" "}
                    alerts
                  </li>
                </ul>
              </div>
            ) : confirmMode === "reset-settings" ? (
              <p className="leading-relaxed">
                Restores General, Restaurant Profile, Billing &amp; Invoice, Tax
                &amp; GST, Payment Methods, Receipt &amp; Printing, Inventory
                Alerts, and Appearance Density/Motion preferences stored in{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] dark:bg-[#252A30]">
                  everykadai-pos-settings
                </code>
                . Existing billing history, menu items, and inventory records remain safe.
              </p>
            ) : (
              <div className="space-y-2 leading-relaxed">
                <p>The following LocalStorage keys will be cleared and re-seeded:</p>
                <ul className="list-disc space-y-1 pl-4 font-mono text-[11px]">
                  <li>hotel-billing-records</li>
                  <li>hotel-menu-items &amp; hotel-menu-categories</li>
                  <li>hotel-inventory-items &amp; hotel-inventory-history</li>
                  <li>hotel-inventory-notifications</li>
                </ul>
                <p>Your current Settings and Login session remain intact.</p>
              </div>
            )}
          </div>

          <AlertDialogFooter className="shrink-0 flex-row justify-end gap-2.5 border-t border-slate-200 bg-slate-50/75 px-5 py-3 dark:border-[#343A40] dark:bg-[#191C20]">
            <AlertDialogCancel
              disabled={isProcessing}
              className="h-9 px-4 text-xs font-semibold focus-visible:ring-[#A11D20]"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              disabled={isProcessing}
              className="h-9 bg-[#A11D20] px-4 text-xs font-semibold text-white hover:bg-[#7A1216] focus-visible:ring-[#A11D20] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
            >
              {confirmMode === "import-data"
                ? "Restore Backup"
                : confirmMode === "reset-settings"
                ? "Restore Defaults"
                : "Clear & Re-seed"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
