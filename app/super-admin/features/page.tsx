import type { Metadata } from "next";
import { FeatureControlsWorkspace } from "@/components/super-admin/feature-controls-workspace";

export const metadata: Metadata = {
  title: "Feature Controls | Super Admin | EveryKadai",
  description:
    "Enable or disable installation modules and export capabilities.",
};

export default function SuperAdminFeaturesPage() {
  return <FeatureControlsWorkspace />;
}
