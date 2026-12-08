export type FeatureId =
  | "billing_pos"
  | "menu_management"
  | "inventory"
  | "reports"
  | "csv_export"
  | "pdf_export";

export type FeatureCategory = "module" | "export";

export interface FeatureDefinition {
  id: FeatureId;
  name: string;
  description: string;
  category: FeatureCategory;
  routes: string[];
  permissionPages: string[];
  defaultEnabled: boolean;
  disableWarning: string;
}

export interface FeatureStateEntry {
  enabled: boolean;
  updatedAt: string | null;
}

export interface StoredFeatureConfig {
  version: number;
  features: Record<FeatureId, FeatureStateEntry>;
  updatedAt: string;
}
