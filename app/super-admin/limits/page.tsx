import type { Metadata } from "next";
import { UsageLimitsWorkspace } from "@/components/super-admin/usage-limits-workspace";

export const metadata: Metadata = {
  title: "Usage Limits | Super Admin | EveryKadai",
  description:
    "Configure and monitor maximum staff users and custom roles for this installation.",
};

export default function SuperAdminLimitsPage() {
  return <UsageLimitsWorkspace />;
}
