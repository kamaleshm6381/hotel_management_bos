import type { RolePermission } from "@/features/permissions/permission-catalog";

export type RoleType = "System" | "Custom";

export interface RoleRecord {
  id: string;
  name: string;
  description: string;
  type: RoleType;
  isSystem: boolean;
  permissions: RolePermission[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCustomRoleInput {
  name: string;
  description: string;
}

export interface UpdateCustomRoleInput {
  name: string;
  description: string;
}
