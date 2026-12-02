import {
  DEFAULT_POS_SETTINGS,
  type PosSettingsConfig,
  type ReceiptPaperSizeOption,
} from "./settings.types";

export const SETTINGS_STORAGE_KEY = "everykadai-pos-settings";
export const RECEIPT_FORMAT_STORAGE_KEY = "hotel-billing-receipt-format";
export const ZOOM_STORAGE_KEY = "hotel_billing_zoom";

export const WORKSPACE_STORAGE_KEYS = {
  bills: "hotel-billing-records",
  menuItems: "hotel-menu-items",
  menuCategories: "hotel-menu-categories",
  inventoryItems: "hotel-inventory-items",
  inventoryHistory: "hotel-inventory-history",
  notifications: "hotel-inventory-notifications",
  settings: SETTINGS_STORAGE_KEY,
  receiptFormat: RECEIPT_FORMAT_STORAGE_KEY,
  zoom: ZOOM_STORAGE_KEY,
} as const;

const ALLOWED_LOGO_MIMES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
];
const MAX_LOGO_BYTES = 2 * 1024 * 1024;

function readInitialReceiptPaperFormat(): ReceiptPaperSizeOption {
  if (typeof window === "undefined") {
    return DEFAULT_POS_SETTINGS.receiptPrinting.paperSize;
  }
  try {
    const saved = localStorage.getItem(RECEIPT_FORMAT_STORAGE_KEY);
    if (saved === "a4" || saved === "80mm") return saved;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_POS_SETTINGS.receiptPrinting.paperSize;
}

export function mergeWithDefaultSettings(
  partial: Partial<PosSettingsConfig> | null | undefined
): PosSettingsConfig {
  const receiptPaperFallback = readInitialReceiptPaperFormat();
  const base = DEFAULT_POS_SETTINGS;
  if (!partial || typeof partial !== "object") {
    return {
      ...base,
      receiptPrinting: {
        ...base.receiptPrinting,
        paperSize: receiptPaperFallback,
      },
    };
  }

  const parsedMethods = Array.isArray(partial.paymentMethods?.methods)
    ? partial.paymentMethods.methods
    : base.paymentMethods.methods;

  const defaultMethodIds = new Set(base.paymentMethods.methods.map((m) => m.id));
  const sanitizedMethods = base.paymentMethods.methods.map((defMethod) => {
    const found = parsedMethods.find((m) => m && m.id === defMethod.id);
    if (!found || !defaultMethodIds.has(defMethod.id)) return defMethod;
    return {
      ...defMethod,
      enabled:
        typeof found.enabled === "boolean" ? found.enabled : defMethod.enabled,
      order: typeof found.order === "number" ? found.order : defMethod.order,
    };
  });

  const orderedMethods = [...sanitizedMethods].sort(
    (a, b) => a.order - b.order
  );
  const candidateDefault = partial.paymentMethods?.defaultMethod;
  const resolvedDefault =
    orderedMethods.find((m) => m.id === candidateDefault && m.enabled)?.id ??
    orderedMethods.find((m) => m.enabled)?.id ??
    "cash";

  return {
    version: 1,
    general: { ...base.general, ...(partial.general ?? {}) },
    restaurantProfile: {
      ...base.restaurantProfile,
      ...(partial.restaurantProfile ?? {}),
    },
    billingInvoice: {
      ...base.billingInvoice,
      ...(partial.billingInvoice ?? {}),
    },
    taxGst: { ...base.taxGst, ...(partial.taxGst ?? {}) },
    paymentMethods: {
      ...base.paymentMethods,
      ...(partial.paymentMethods ?? {}),
      defaultMethod: resolvedDefault,
      methods: orderedMethods,
    },
    receiptPrinting: {
      ...base.receiptPrinting,
      paperSize: receiptPaperFallback,
      ...(partial.receiptPrinting ?? {}),
    },
    inventoryAlerts: {
      ...base.inventoryAlerts,
      ...(partial.inventoryAlerts ?? {}),
    },
    appearance: {
      ...base.appearance,
      ...(partial.appearance ?? {}),
    },
    dataMetadata: {
      ...base.dataMetadata,
      ...(partial.dataMetadata ?? {}),
    },
  };
}

export function getStoredSettings(): PosSettingsConfig {
  if (typeof window === "undefined") {
    return DEFAULT_POS_SETTINGS;
  }

  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) {
      const initial = mergeWithDefaultSettings(null);
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<PosSettingsConfig>;
    return mergeWithDefaultSettings(parsed);
  } catch {
    return mergeWithDefaultSettings(null);
  }
}

export function saveStoredSettings(settings: PosSettingsConfig): boolean {
  if (typeof window === "undefined") return false;
  try {
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    if (
      settings.receiptPrinting.paperSize === "80mm" ||
      settings.receiptPrinting.paperSize === "a4"
    ) {
      localStorage.setItem(
        RECEIPT_FORMAT_STORAGE_KEY,
        settings.receiptPrinting.paperSize
      );
    }
    return true;
  } catch {
    return false;
  }
}

export function applyAppearanceDomPreferences(
  appearance: PosSettingsConfig["appearance"]
): void {
  if (typeof document === "undefined") return;
  document.documentElement.setAttribute("data-ui-density", appearance.density);
  document.documentElement.setAttribute(
    "data-reduce-motion",
    appearance.reduceMotion ? "true" : "false"
  );
}

/** Validates and compresses an uploaded restaurant logo for LocalStorage. */
export async function processRestaurantLogoFile(file: File): Promise<string> {
  const mime = file.type.toLowerCase();
  if (!ALLOWED_LOGO_MIMES.includes(mime)) {
    throw new Error("Please select a PNG, JPG, or WEBP logo image.");
  }
  if (file.size > MAX_LOGO_BYTES) {
    throw new Error("Logo file size must be 2 MB or smaller.");
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read logo file."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read logo file."));
    reader.readAsDataURL(file);
  });

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 320;
      const longest = Math.max(img.width, img.height);
      if (!longest || longest <= maxDim) {
        resolve(rawDataUrl);
        return;
      }

      const scale = maxDim / longest;
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const outputMime = mime === "image/png" ? "image/png" : "image/jpeg";
      resolve(canvas.toDataURL(outputMime, 0.88));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

export type LocalStorageStatsSnapshot = {
  billsCount: number;
  menuItemsCount: number;
  inventoryCount: number;
  movementsCount: number;
  notificationsCount: number;
  estimatedKb: number;
};

function safeParseArrayLength(key: string): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return 0;
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function getLocalStorageStatsSnapshot(): LocalStorageStatsSnapshot {
  if (typeof window === "undefined") {
    return {
      billsCount: 0,
      menuItemsCount: 0,
      inventoryCount: 0,
      movementsCount: 0,
      notificationsCount: 0,
      estimatedKb: 0,
    };
  }

  let totalBytes = 0;
  for (const key of Object.values(WORKSPACE_STORAGE_KEYS)) {
    try {
      const val = localStorage.getItem(key);
      if (val) totalBytes += key.length + val.length;
    } catch {
      // ignore
    }
  }

  return {
    billsCount: safeParseArrayLength(WORKSPACE_STORAGE_KEYS.bills),
    menuItemsCount: safeParseArrayLength(WORKSPACE_STORAGE_KEYS.menuItems),
    inventoryCount: safeParseArrayLength(WORKSPACE_STORAGE_KEYS.inventoryItems),
    movementsCount: safeParseArrayLength(WORKSPACE_STORAGE_KEYS.inventoryHistory),
    notificationsCount: safeParseArrayLength(WORKSPACE_STORAGE_KEYS.notifications),
    estimatedKb: Math.max(1, Math.round((totalBytes * 2) / 1024)),
  };
}

export type ExportBackupPayload = {
  app: "EveryKadai Restaurant POS";
  schemaVersion: 1;
  exportedAt: string;
  datasets: {
    bills: unknown[];
    menuItems: unknown[];
    menuCategories: unknown[];
    inventoryItems: unknown[];
    inventoryHistory: unknown[];
    notifications: unknown[];
    settings: PosSettingsConfig;
  };
};

function safeReadArray(key: string): unknown[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function buildWorkspaceExportPayload(
  settings: PosSettingsConfig
): ExportBackupPayload {
  return {
    app: "EveryKadai Restaurant POS",
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    datasets: {
      bills: safeReadArray(WORKSPACE_STORAGE_KEYS.bills),
      menuItems: safeReadArray(WORKSPACE_STORAGE_KEYS.menuItems),
      menuCategories: safeReadArray(WORKSPACE_STORAGE_KEYS.menuCategories),
      inventoryItems: safeReadArray(WORKSPACE_STORAGE_KEYS.inventoryItems),
      inventoryHistory: safeReadArray(WORKSPACE_STORAGE_KEYS.inventoryHistory),
      notifications: safeReadArray(WORKSPACE_STORAGE_KEYS.notifications),
      settings,
    },
  };
}

export function parseAndValidateBackupJson(rawText: string): ExportBackupPayload {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error("The selected file does not contain valid JSON.");
  }

  if (!parsed || typeof parsed !== "object") {
    throw new Error("Backup file format is invalid.");
  }

  const record = parsed as Record<string, unknown>;
  if (
    record.app !== "EveryKadai Restaurant POS" ||
    record.schemaVersion !== 1 ||
    !record.datasets ||
    typeof record.datasets !== "object"
  ) {
    throw new Error(
      "This JSON file is not a recognized EveryKadai POS backup snapshot."
    );
  }

  const ds = record.datasets as Record<string, unknown>;
  const arrayKeys = [
    "bills",
    "menuItems",
    "menuCategories",
    "inventoryItems",
    "inventoryHistory",
    "notifications",
  ] as const;

  for (const key of arrayKeys) {
    if (!Array.isArray(ds[key])) {
      throw new Error(`Invalid backup data: '${key}' must be an array.`);
    }
  }

  return {
    app: "EveryKadai Restaurant POS",
    schemaVersion: 1,
    exportedAt:
      typeof record.exportedAt === "string"
        ? record.exportedAt
        : new Date().toISOString(),
    datasets: {
      bills: ds.bills as unknown[],
      menuItems: ds.menuItems as unknown[],
      menuCategories: ds.menuCategories as unknown[],
      inventoryItems: ds.inventoryItems as unknown[],
      inventoryHistory: ds.inventoryHistory as unknown[],
      notifications: ds.notifications as unknown[],
      settings: mergeWithDefaultSettings(
        ds.settings as Partial<PosSettingsConfig> | undefined
      ),
    },
  };
}

export function applyImportedWorkspacePayload(payload: ExportBackupPayload): void {
  if (typeof window === "undefined") return;
  const { datasets } = payload;

  if (datasets.bills.length > 0) {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEYS.bills,
      JSON.stringify(datasets.bills)
    );
  }
  if (datasets.menuItems.length > 0) {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEYS.menuItems,
      JSON.stringify(datasets.menuItems)
    );
  }
  if (datasets.menuCategories.length > 0) {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEYS.menuCategories,
      JSON.stringify(datasets.menuCategories)
    );
  }
  if (datasets.inventoryItems.length > 0) {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEYS.inventoryItems,
      JSON.stringify(datasets.inventoryItems)
    );
  }
  if (datasets.inventoryHistory.length > 0) {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEYS.inventoryHistory,
      JSON.stringify(datasets.inventoryHistory)
    );
  }
  if (datasets.notifications.length > 0) {
    localStorage.setItem(
      WORKSPACE_STORAGE_KEYS.notifications,
      JSON.stringify(datasets.notifications)
    );
  }

  saveStoredSettings(datasets.settings);
}

export function clearWorkspaceDemoRecords(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(WORKSPACE_STORAGE_KEYS.bills);
  localStorage.removeItem(WORKSPACE_STORAGE_KEYS.menuItems);
  localStorage.removeItem(WORKSPACE_STORAGE_KEYS.menuCategories);
  localStorage.removeItem(WORKSPACE_STORAGE_KEYS.inventoryItems);
  localStorage.removeItem(WORKSPACE_STORAGE_KEYS.inventoryHistory);
  localStorage.removeItem(WORKSPACE_STORAGE_KEYS.notifications);
  localStorage.removeItem("hotel-menu-seed-chinese-fastfood-v1");
}

/** Optional soft Web Audio API click tone for sound-feedback toggle preview. */
export function playFeedbackBeep(): void {
  if (typeof window === "undefined") return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  } catch {
    // ignore audio block errors
  }
}
