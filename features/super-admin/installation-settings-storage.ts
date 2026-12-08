import type {
  ApplicationPreferenceSettings,
  InstallationSettingsConfig,
} from "./installation-settings.types";

export const INSTALLATION_SETTINGS_STORAGE_KEY =
  "everykadai-installation-settings";

export const APPLICATION_VERSION = "0.1.0";
export const FRAMEWORK_VERSION = "Next.js 16.4.0";

function generateStableInstallationId(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return `ek-inst-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  }
  return `ek-inst-${Date.now().toString(36)}`;
}

export function getDefaultInstallationSettings(
  existingId?: string,
  existingCreatedAt?: string
): InstallationSettingsConfig {
  const now = new Date().toISOString();
  return {
    version: 1,
    installation: {
      installationId: existingId || generateStableInstallationId(),
      installationName: "EveryKadai Restaurant",
      softwareName: "EveryKadai",
      deploymentType: "Single Restaurant Installation",
      createdAt: existingCreatedAt || now,
      applicationVersion: APPLICATION_VERSION,
      status: "Active",
    },
    superAdminProfile: {
      displayName: "Super Admin",
    },
    sessionPreferences: {
      idleWarningEnabled: false,
      sessionTimeoutMinutes: 60,
    },
    applicationPreferences: {
      defaultTheme: "system",
      defaultLandingPage: "/super-admin",
      dateFormat: "DD/MM/YYYY",
      timeFormat: "12h",
      numberFormat: "en-IN",
    },
    updatedAt: now,
  };
}

function isOneOf<T extends string>(val: unknown, allowed: readonly T[]): val is T {
  return typeof val === "string" && (allowed as readonly string[]).includes(val);
}

export function sanitizeInstallationSettings(
  raw: unknown,
  fallbackBase?: InstallationSettingsConfig
): InstallationSettingsConfig {
  const defaults = fallbackBase ?? getDefaultInstallationSettings();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return defaults;
  }

  const candidate = raw as Partial<InstallationSettingsConfig>;
  const rawInst = candidate.installation;
  const rawProfile = candidate.superAdminProfile;
  const rawSession = candidate.sessionPreferences;
  const rawPrefs = candidate.applicationPreferences;

  const installationId =
    typeof rawInst?.installationId === "string" &&
    rawInst.installationId.trim().length >= 4
      ? rawInst.installationId.trim()
      : defaults.installation.installationId;

  const installationName =
    typeof rawInst?.installationName === "string" &&
    rawInst.installationName.trim().length >= 2
      ? rawInst.installationName.trim().slice(0, 80)
      : defaults.installation.installationName;

  const createdAt =
    typeof rawInst?.createdAt === "string" && !Number.isNaN(Date.parse(rawInst.createdAt))
      ? rawInst.createdAt
      : defaults.installation.createdAt;

  const displayName =
    typeof rawProfile?.displayName === "string" &&
    rawProfile.displayName.trim().length >= 2
      ? rawProfile.displayName.trim().slice(0, 60)
      : defaults.superAdminProfile.displayName;

  const timeoutRaw = rawSession?.sessionTimeoutMinutes;
  const sessionTimeoutMinutes =
    typeof timeoutRaw === "number" &&
    Number.isInteger(timeoutRaw) &&
    timeoutRaw >= 5 &&
    timeoutRaw <= 480
      ? timeoutRaw
      : defaults.sessionPreferences.sessionTimeoutMinutes;

  const prefs: ApplicationPreferenceSettings = {
    defaultTheme: isOneOf(rawPrefs?.defaultTheme, ["system", "light", "dark"] as const)
      ? rawPrefs.defaultTheme
      : defaults.applicationPreferences.defaultTheme,
    defaultLandingPage: isOneOf(
      rawPrefs?.defaultLandingPage,
      ["/super-admin", "/", "/overview"] as const
    )
      ? rawPrefs.defaultLandingPage
      : defaults.applicationPreferences.defaultLandingPage,
    dateFormat: isOneOf(
      rawPrefs?.dateFormat,
      ["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"] as const
    )
      ? rawPrefs.dateFormat
      : defaults.applicationPreferences.dateFormat,
    timeFormat: isOneOf(rawPrefs?.timeFormat, ["12h", "24h"] as const)
      ? rawPrefs.timeFormat
      : defaults.applicationPreferences.timeFormat,
    numberFormat: isOneOf(rawPrefs?.numberFormat, ["en-IN", "en-US"] as const)
      ? rawPrefs.numberFormat
      : defaults.applicationPreferences.numberFormat,
  };

  return {
    version: 1,
    installation: {
      installationId,
      installationName,
      softwareName: "EveryKadai",
      deploymentType: "Single Restaurant Installation",
      createdAt,
      applicationVersion: APPLICATION_VERSION,
      status: "Active",
    },
    superAdminProfile: {
      displayName,
    },
    sessionPreferences: {
      idleWarningEnabled:
        typeof rawSession?.idleWarningEnabled === "boolean"
          ? rawSession.idleWarningEnabled
          : defaults.sessionPreferences.idleWarningEnabled,
      sessionTimeoutMinutes,
    },
    applicationPreferences: prefs,
    updatedAt:
      typeof candidate.updatedAt === "string"
        ? candidate.updatedAt
        : defaults.updatedAt,
  };
}

export function readStoredInstallationSettings(): InstallationSettingsConfig {
  if (typeof window === "undefined") {
    return getDefaultInstallationSettings(
      "ek-inst-ssr",
      "2026-01-01T00:00:00.000Z"
    );
  }

  try {
    const raw = localStorage.getItem(INSTALLATION_SETTINGS_STORAGE_KEY);
    if (!raw) {
      // Generate once and persist immediately so installationId stays stable across refreshes
      const initialized = getDefaultInstallationSettings();
      writeStoredInstallationSettings(initialized);
      return initialized;
    }

    const sanitized = sanitizeInstallationSettings(JSON.parse(raw));
    return sanitized;
  } catch (e) {
    console.error("Error reading installation settings from storage:", e);
    return getDefaultInstallationSettings();
  }
}

export function writeStoredInstallationSettings(
  config: InstallationSettingsConfig
): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      INSTALLATION_SETTINGS_STORAGE_KEY,
      JSON.stringify(config)
    );
  } catch (e) {
    console.error("Error writing installation settings to storage:", e);
  }
}
