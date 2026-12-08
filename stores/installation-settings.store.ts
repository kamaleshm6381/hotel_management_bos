import { create } from "zustand";
import type {
  ApplicationPreferenceSettings,
  InstallationSettingsConfig,
  SessionPreferenceSettings,
} from "@/features/super-admin/installation-settings.types";
import {
  getDefaultInstallationSettings,
  readStoredInstallationSettings,
  writeStoredInstallationSettings,
} from "@/features/super-admin/installation-settings-storage";
import { useAuthStore } from "@/stores/auth.store";

interface SettingsActionResult {
  success: boolean;
  message: string;
}

interface InstallationSettingsState {
  config: InstallationSettingsConfig;
  loaded: boolean;
  loadSettings: () => void;
  updateInstallationName: (name: string) => SettingsActionResult;
  updateSuperAdminDisplayName: (displayName: string) => SettingsActionResult;
  updateSessionPreferences: (
    prefs: SessionPreferenceSettings
  ) => SettingsActionResult;
  updateApplicationPreferences: (
    prefs: ApplicationPreferenceSettings
  ) => SettingsActionResult;
}

function assertSuperAdmin(): SettingsActionResult | null {
  if (useAuthStore.getState().user?.accountType !== "super_admin") {
    return {
      success: false,
      message:
        "Permission denied: only Super Admin can modify installation settings.",
    };
  }
  return null;
}

export const useInstallationSettingsStore =
  create<InstallationSettingsState>((set, get) => ({
    config: getDefaultInstallationSettings(
      "ek-inst-ssr",
      "2026-01-01T00:00:00.000Z"
    ),
    loaded: false,

    loadSettings: () => {
      if (typeof window === "undefined") return;
      const stored = readStoredInstallationSettings();
      set({ config: stored, loaded: true });
    },

    updateInstallationName: (name: string) => {
      const denied = assertSuperAdmin();
      if (denied) return denied;

      const clean = name.trim();
      if (clean.length < 2 || clean.length > 80) {
        return {
          success: false,
          message: "Installation name must be between 2 and 80 characters.",
        };
      }

      const current = get().loaded
        ? get().config
        : readStoredInstallationSettings();
      const now = new Date().toISOString();
      const updated: InstallationSettingsConfig = {
        ...current,
        installation: {
          ...current.installation,
          installationName: clean,
        },
        updatedAt: now,
      };
      writeStoredInstallationSettings(updated);
      set({ config: updated, loaded: true });
      return {
        success: true,
        message: "Installation information saved.",
      };
    },

    updateSuperAdminDisplayName: (displayName: string) => {
      const denied = assertSuperAdmin();
      if (denied) return denied;

      const clean = displayName.trim();
      if (clean.length < 2 || clean.length > 60) {
        return {
          success: false,
          message: "Display name must be between 2 and 60 characters.",
        };
      }

      const current = get().loaded
        ? get().config
        : readStoredInstallationSettings();
      const now = new Date().toISOString();
      const updated: InstallationSettingsConfig = {
        ...current,
        superAdminProfile: {
          displayName: clean,
        },
        updatedAt: now,
      };
      writeStoredInstallationSettings(updated);
      set({ config: updated, loaded: true });
      return {
        success: true,
        message: "Super Admin display profile saved.",
      };
    },

    updateSessionPreferences: (prefs: SessionPreferenceSettings) => {
      const denied = assertSuperAdmin();
      if (denied) return denied;

      if (
        !Number.isInteger(prefs.sessionTimeoutMinutes) ||
        prefs.sessionTimeoutMinutes < 5 ||
        prefs.sessionTimeoutMinutes > 480
      ) {
        return {
          success: false,
          message: "Session timeout must be a whole number between 5 and 480 minutes.",
        };
      }

      const current = get().loaded
        ? get().config
        : readStoredInstallationSettings();
      const now = new Date().toISOString();
      const updated: InstallationSettingsConfig = {
        ...current,
        sessionPreferences: {
          idleWarningEnabled: Boolean(prefs.idleWarningEnabled),
          sessionTimeoutMinutes: prefs.sessionTimeoutMinutes,
        },
        updatedAt: now,
      };
      writeStoredInstallationSettings(updated);
      set({ config: updated, loaded: true });
      return {
        success: true,
        message: "Session preferences saved.",
      };
    },

    updateApplicationPreferences: (prefs: ApplicationPreferenceSettings) => {
      const denied = assertSuperAdmin();
      if (denied) return denied;

      const current = get().loaded
        ? get().config
        : readStoredInstallationSettings();
      const now = new Date().toISOString();
      const updated: InstallationSettingsConfig = {
        ...current,
        applicationPreferences: { ...prefs },
        updatedAt: now,
      };
      writeStoredInstallationSettings(updated);
      set({ config: updated, loaded: true });
      return {
        success: true,
        message: "Application preferences saved.",
      };
    },
  }));
