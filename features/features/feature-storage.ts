import { FEATURE_CATALOG } from "./feature-catalog";
import type {
  FeatureId,
  FeatureStateEntry,
  StoredFeatureConfig,
} from "./feature-controls.types";

export const INSTALLATION_FEATURES_STORAGE_KEY =
  "everykadai-installation-features";

export function getDefaultFeatureConfig(): StoredFeatureConfig {
  const features = {} as Record<FeatureId, FeatureStateEntry>;
  for (const def of FEATURE_CATALOG) {
    features[def.id] = {
      enabled: def.defaultEnabled,
      updatedAt: null,
    };
  }
  return {
    version: 1,
    features,
    updatedAt: new Date(0).toISOString(),
  };
}

export function sanitizeFeatureConfig(raw: unknown): StoredFeatureConfig {
  const defaults = getDefaultFeatureConfig();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return defaults;
  }

  const candidate = raw as Partial<StoredFeatureConfig>;
  const rawFeatures =
    candidate.features &&
    typeof candidate.features === "object" &&
    !Array.isArray(candidate.features)
      ? (candidate.features as Record<string, unknown>)
      : {};

  const sanitizedFeatures = { ...defaults.features };
  for (const def of FEATURE_CATALOG) {
    const entry = rawFeatures[def.id];
    if (entry && typeof entry === "object" && !Array.isArray(entry)) {
      const typed = entry as Partial<FeatureStateEntry>;
      sanitizedFeatures[def.id] = {
        enabled:
          typeof typed.enabled === "boolean"
            ? typed.enabled
            : def.defaultEnabled,
        updatedAt:
          typeof typed.updatedAt === "string" ? typed.updatedAt : null,
      };
    }
  }

  return {
    version: 1,
    features: sanitizedFeatures,
    updatedAt:
      typeof candidate.updatedAt === "string"
        ? candidate.updatedAt
        : defaults.updatedAt,
  };
}

export function readStoredFeatureConfig(): StoredFeatureConfig {
  if (typeof window === "undefined") {
    return getDefaultFeatureConfig();
  }
  try {
    const raw = localStorage.getItem(INSTALLATION_FEATURES_STORAGE_KEY);
    if (!raw) return getDefaultFeatureConfig();
    return sanitizeFeatureConfig(JSON.parse(raw));
  } catch (e) {
    console.error("Error reading installation features from storage:", e);
    return getDefaultFeatureConfig();
  }
}

export function writeStoredFeatureConfig(config: StoredFeatureConfig): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      INSTALLATION_FEATURES_STORAGE_KEY,
      JSON.stringify(config)
    );
  } catch (e) {
    console.error("Error writing installation features to storage:", e);
  }
}

export function isFeatureEnabledInStorage(
  featureId: FeatureId,
  config?: StoredFeatureConfig
): boolean {
  const resolved = config ?? readStoredFeatureConfig();
  return resolved.features[featureId]?.enabled ?? true;
}
