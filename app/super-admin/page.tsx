import type { Metadata } from "next";
import { SuperAdminDashboard } from "@/components/super-admin/super-admin-dashboard";

export const metadata: Metadata = {
  title: "Super Admin Dashboard | EveryKadai",
  description:
    "Manage your EveryKadai platform, restaurant accounts, and global controls.",
};

export default function SuperAdminPage() {
  return <SuperAdminDashboard />;
}
