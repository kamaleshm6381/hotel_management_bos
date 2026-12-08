"use client";

import { useEffect } from "react";
import type { FeatureId } from "@/features/features/feature-controls.types";
import { useFeatureControlsStore } from "@/stores/feature-controls.store";

export function useFeatureEnabled(featureId: FeatureId): boolean {
  const config = useFeatureControlsStore((s) => s.config);
  const loaded = useFeatureControlsStore((s) => s.loaded);
  const loadFeatures = useFeatureControlsStore((s) => s.loadFeatures);

  useEffect(() => {
    if (!loaded) {
      loadFeatures();
    }
  }, [loaded, loadFeatures]);

  return config.features[featureId]?.enabled ?? true;
}
