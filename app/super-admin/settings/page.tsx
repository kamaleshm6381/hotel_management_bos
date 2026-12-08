import type { Metadata } from "next";
import { SuperAdminSettingsWorkspace } from "@/components/super-admin/super-admin-settings-workspace";

export const metadata: Metadata = {
  title: "Settings | Super Admin | EveryKadai",
  description:
    "Manage installation settings, Super Admin profile, session preferences, and prototype backups.",
};

export default function SuperAdminSettingsPage() {
  return <SuperAdminSettingsWorkspace />;
}
