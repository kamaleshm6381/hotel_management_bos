import type { Metadata } from "next";
import { RoleManagementWorkspace } from "@/components/roles/role-management-workspace";

export const metadata: Metadata = {
  title: "Role Management | Super Admin | EveryKadai",
  description:
    "Create and manage custom roles and role limits for this installation.",
};

export default function SuperAdminRolesPage() {
  return <RoleManagementWorkspace />;
}
