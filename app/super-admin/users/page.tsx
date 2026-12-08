import type { Metadata } from "next";
import { UserManagementWorkspace } from "@/components/users/user-management-workspace";

export const metadata: Metadata = {
  title: "User Management | Super Admin | EveryKadai",
  description: "Manage staff accounts and user limits for this installation.",
};

export default function SuperAdminUsersPage() {
  return <UserManagementWorkspace canConfigureLimit />;
}
