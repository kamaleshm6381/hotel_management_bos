import { create } from "zustand";
import { toast } from "sonner";
import { checkCurrentUserPermission } from "@/features/permissions/permission-utils";

import {
  DEFAULT_POS_SETTINGS,
  type PosSettingsConfig,
} from "@/features/settings/settings.types";
import {
  applyAppearanceDomPreferences,
  getStoredSettings,
  saveStoredSettings,
} from "@/features/settings/settings-storage";

type SettingsSectionKey = Exclude<keyof PosSettingsConfig, "version">;

type SettingsStore = {
  settings: PosSettingsConfig;
  loaded: boolean;
  loadSettings: () => void;
  saveAllSettings: (next: PosSettingsConfig) => boolean;
  updateSection: <K extends SettingsSectionKey>(
    section: K,
    nextValue: PosSettingsConfig[K]
  ) => boolean;
  resetSection: <K extends SettingsSectionKey>(section: K) => boolean;
  resetAllSettings: () => boolean;
  setLastExportAt: (isoTimestamp: string) => void;
};

export const useSettingsStore = create<SettingsStore>((set, get) => ({
  settings: DEFAULT_POS_SETTINGS,
  loaded: false,

  loadSettings: () => {
    if (typeof window === "undefined") return;
    const stored = getStoredSettings();
    applyAppearanceDomPreferences(stored.appearance);
    set({ settings: stored, loaded: true });
  },

  saveAllSettings: (next) => {
    if (!checkCurrentUserPermission("settings.edit")) {
      toast.error("Permission denied: you cannot modify settings.");
      return false;
    }
    const ok = saveStoredSettings(next);
    if (ok) {
      applyAppearanceDomPreferences(next.appearance);
      set({ settings: next, loaded: true });
    }
    return ok;
  },

  updateSection: (section, nextValue) => {
    if (!checkCurrentUserPermission("settings.edit")) {
      toast.error("Permission denied: you cannot modify settings.");
      return false;
    }
    const current = get().loaded ? get().settings : getStoredSettings();
    const updated: PosSettingsConfig = {
      ...current,
      [section]: nextValue,
    };

    const ok = saveStoredSettings(updated);
    if (ok) {
      if (section === "appearance") {
        applyAppearanceDomPreferences(updated.appearance);
      }
      set({ settings: updated, loaded: true });
    }
    return ok;
  },

  resetSection: (section) => {
    if (!checkCurrentUserPermission("settings.edit")) {
      toast.error("Permission denied: you cannot reset settings.");
      return false;
    }
    const current = get().loaded ? get().settings : getStoredSettings();
    const updated: PosSettingsConfig = {
      ...current,
      [section]: DEFAULT_POS_SETTINGS[section],
    };

    const ok = saveStoredSettings(updated);
    if (ok) {
      if (section === "appearance") {
        applyAppearanceDomPreferences(updated.appearance);
      }
      set({ settings: updated, loaded: true });
    }
    return ok;
  },

  resetAllSettings: () => {
    if (!checkCurrentUserPermission("settings.edit")) {
      toast.error("Permission denied: you cannot reset settings.");
      return false;
    }
    const ok = saveStoredSettings(DEFAULT_POS_SETTINGS);
    if (ok) {
      applyAppearanceDomPreferences(DEFAULT_POS_SETTINGS.appearance);
      set({ settings: DEFAULT_POS_SETTINGS, loaded: true });
    }
    return ok;
  },

  setLastExportAt: (isoTimestamp) => {
    const current = get().loaded ? get().settings : getStoredSettings();
    const updated: PosSettingsConfig = {
      ...current,
      dataMetadata: {
        ...current.dataMetadata,
        lastExportAt: isoTimestamp,
      },
    };
    if (saveStoredSettings(updated)) {
      set({ settings: updated, loaded: true });
    }
  },
}));
