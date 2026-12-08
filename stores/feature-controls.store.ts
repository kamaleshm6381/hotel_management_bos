import { create } from "zustand";
import { FEATURE_MAP } from "@/features/features/feature-catalog";
import type {
  FeatureId,
  StoredFeatureConfig,
} from "@/features/features/feature-controls.types";
import {
  getDefaultFeatureConfig,
  readStoredFeatureConfig,
  writeStoredFeatureConfig,
} from "@/features/features/feature-storage";
import { useAuthStore } from "@/stores/auth.store";

interface FeatureActionResult {
  success: boolean;
  message: string;
}

interface FeatureControlsState {
  config: StoredFeatureConfig;
  loaded: boolean;
  loadFeatures: () => void;
  setFeatureEnabled: (
    featureId: FeatureId,
    enabled: boolean
  ) => FeatureActionResult;
  resetFeaturesToDefault: () => FeatureActionResult;
}

export const useFeatureControlsStore = create<FeatureControlsState>(
  (set, get) => ({
    config: getDefaultFeatureConfig(),
    loaded: false,

    loadFeatures: () => {
      if (typeof window === "undefined") return;
      const stored = readStoredFeatureConfig();
      set({ config: stored, loaded: true });
    },

    setFeatureEnabled: (featureId: FeatureId, enabled: boolean) => {
      if (useAuthStore.getState().user?.accountType !== "super_admin") {
        return {
          success: false,
          message:
            "Permission denied: only Super Admin can modify installation features.",
        };
      }

      const def = FEATURE_MAP[featureId];
      if (!def) {
        return {
          success: false,
          message: "Unknown feature identifier.",
        };
      }

      const current = get().loaded ? get().config : readStoredFeatureConfig();
      const now = new Date().toISOString();
      const updated: StoredFeatureConfig = {
        ...current,
        features: {
          ...current.features,
          [featureId]: {
            enabled,
            updatedAt: now,
          },
        },
        updatedAt: now,
      };

      writeStoredFeatureConfig(updated);
      set({ config: updated, loaded: true });

      return {
        success: true,
        message: enabled
          ? `"${def.name}" has been enabled for this installation.`
          : `"${def.name}" has been disabled for this installation.`,
      };
    },

    resetFeaturesToDefault: () => {
      if (useAuthStore.getState().user?.accountType !== "super_admin") {
        return {
          success: false,
          message:
            "Permission denied: only Super Admin can reset installation features.",
        };
      }

      const defaults = getDefaultFeatureConfig();
      const now = new Date().toISOString();
      const updated: StoredFeatureConfig = {
        ...defaults,
        updatedAt: now,
      };

      writeStoredFeatureConfig(updated);
      set({ config: updated, loaded: true });

      return {
        success: true,
        message: "All installation features have been restored to enabled.",
      };
    },
  })
);
