import { create } from "zustand";
import {
  sanitizeRolePermissions,
  type RolePermission,
} from "@/features/permissions/permission-catalog";
import {
  SYSTEM_ROLES,
  getResolvedSystemRoles,
  readStoredCustomRoles,
  readSystemRolePermissionsMap,
  writeStoredCustomRoles,
  writeSystemRolePermissionsMap,
} from "@/features/roles/role-storage";
import type {
  CreateCustomRoleInput,
  RoleRecord,
  UpdateCustomRoleInput,
} from "@/features/roles/role-management.types";
import {
  DEFAULT_MAX_CUSTOM_ROLES,
  readInstallationUserLimit,
  readStoredStaffUsers,
  writeInstallationCustomRolesLimit,
} from "@/features/users/user-storage";
import { useAuthStore } from "@/stores/auth.store";
import { useUserManagementStore } from "@/stores/user-management.store";

interface RoleActionResult {
  success: boolean;
  message: string;
  role?: RoleRecord;
}

interface RoleManagementState {
  roles: RoleRecord[];
  maxCustomRolesLimit: number;
  loaded: boolean;
  loadRoles: () => void;
  createCustomRole: (input: CreateCustomRoleInput) => RoleActionResult;
  updateCustomRole: (
    id: string,
    input: UpdateCustomRoleInput
  ) => RoleActionResult;
  deleteCustomRole: (id: string) => RoleActionResult;
  updateRolePermissions: (
    roleId: string,
    permissions: RolePermission[]
  ) => RoleActionResult;
  resetRolePermissions: (roleId: string) => RoleActionResult;
  updateMaxCustomRolesLimit: (limit: number) => RoleActionResult;
}

function generateCustomRoleId(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return `role-custom-${globalThis.crypto.randomUUID()}`;
  }
  return `role-custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export const useRoleManagementStore = create<RoleManagementState>(
  (set, get) => ({
    roles: SYSTEM_ROLES,
    maxCustomRolesLimit: DEFAULT_MAX_CUSTOM_ROLES,
    loaded: false,

    loadRoles: () => {
      if (typeof window === "undefined") return;
      const customRoles = readStoredCustomRoles();
      const limitConfig = readInstallationUserLimit();
      set({
        roles: [...getResolvedSystemRoles(), ...customRoles],
        maxCustomRolesLimit: limitConfig.maxCustomRoles,
        loaded: true,
      });
    },

    createCustomRole: (input: CreateCustomRoleInput) => {
      if (!get().loaded) {
        get().loadRoles();
      }

      const customRoles = readStoredCustomRoles();
      const currentLimit = readInstallationUserLimit().maxCustomRoles;

      if (customRoles.length >= currentLimit) {
        return {
          success: false,
          message: `Custom role limit reached (${currentLimit} maximum). Increase the installation role limit or remove unused custom roles.`,
        };
      }

      const cleanName = input.name.trim();
      const cleanDescription = input.description.trim();

      if (!cleanName) {
        return {
          success: false,
          message: "Role name is required.",
        };
      }

      if (cleanName.toLowerCase() === "super admin") {
        return {
          success: false,
          message: `"Super Admin" is a reserved installation role name.`,
        };
      }

      const allRoles = [...SYSTEM_ROLES, ...customRoles];
      const duplicate = allRoles.some(
        (r) => r.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          success: false,
          message: `Role "${cleanName}" already exists. Please choose a unique role name.`,
        };
      }

      const now = new Date().toISOString();
      const newRole: RoleRecord = {
        id: generateCustomRoleId(),
        name: cleanName,
        description: cleanDescription,
        type: "Custom",
        isSystem: false,
        // New custom roles start with no permissions (default deny)
        permissions: [],
        createdAt: now,
        updatedAt: now,
      };

      const updatedCustom = [...customRoles, newRole];
      writeStoredCustomRoles(updatedCustom);

      set({
        roles: [...getResolvedSystemRoles(), ...updatedCustom],
        maxCustomRolesLimit: currentLimit,
        loaded: true,
      });

      return {
        success: true,
        message: `Custom role "${newRole.name}" created successfully.`,
        role: newRole,
      };
    },

    updateCustomRole: (id: string, input: UpdateCustomRoleInput) => {
      if (SYSTEM_ROLES.some((r) => r.id === id)) {
        return {
          success: false,
          message: "Protected system roles cannot be edited.",
        };
      }

      const customRoles = readStoredCustomRoles();
      const idx = customRoles.findIndex((r) => r.id === id);
      if (idx === -1) {
        return {
          success: false,
          message: "Custom role record not found.",
        };
      }

      const cleanName = input.name.trim();
      const cleanDescription = input.description.trim();

      if (!cleanName) {
        return {
          success: false,
          message: "Role name is required.",
        };
      }

      if (cleanName.toLowerCase() === "super admin") {
        return {
          success: false,
          message: `"Super Admin" is a reserved installation role name.`,
        };
      }

      const allRoles = [...SYSTEM_ROLES, ...customRoles];
      const duplicate = allRoles.some(
        (r) => r.id !== id && r.name.toLowerCase() === cleanName.toLowerCase()
      );
      if (duplicate) {
        return {
          success: false,
          message: `Role "${cleanName}" already exists. Please choose a unique role name.`,
        };
      }

      const updatedRole: RoleRecord = {
        ...customRoles[idx],
        name: cleanName,
        description: cleanDescription,
        updatedAt: new Date().toISOString(),
      };

      const updatedCustom = [...customRoles];
      updatedCustom[idx] = updatedRole;
      writeStoredCustomRoles(updatedCustom);

      set({
        roles: [...getResolvedSystemRoles(), ...updatedCustom],
      });

      // Refresh User Management store so assigned users immediately display the updated role name
      useUserManagementStore.getState().loadUsers();

      return {
        success: true,
        message: `Role "${updatedRole.name}" updated successfully.`,
        role: updatedRole,
      };
    },

    deleteCustomRole: (id: string) => {
      if (SYSTEM_ROLES.some((r) => r.id === id)) {
        return {
          success: false,
          message: "Protected system roles cannot be deleted.",
        };
      }

      const customRoles = readStoredCustomRoles();
      const target = customRoles.find((r) => r.id === id);
      if (!target) {
        return {
          success: false,
          message: "Custom role record not found.",
        };
      }

      const assignedUsers = readStoredStaffUsers().filter(
        (u) => u.roleId === id
      );
      if (assignedUsers.length > 0) {
        return {
          success: false,
          message: `Cannot delete "${target.name}" because it is assigned to ${assignedUsers.length} staff ${assignedUsers.length === 1 ? "user" : "users"}. Reassign those users first.`,
        };
      }

      const updatedCustom = customRoles.filter((r) => r.id !== id);
      writeStoredCustomRoles(updatedCustom);

      set({
        roles: [...getResolvedSystemRoles(), ...updatedCustom],
      });

      return {
        success: true,
        message: `Custom role "${target.name}" deleted.`,
      };
    },

    updateRolePermissions: (roleId: string, permissions: RolePermission[]) => {
      const sanitized = sanitizeRolePermissions(permissions);
      const isSystemRole = SYSTEM_ROLES.some((r) => r.id === roleId);

      if (isSystemRole) {
        const map = readSystemRolePermissionsMap();
        map[roleId] = sanitized;
        writeSystemRolePermissionsMap(map);

        const customRoles = readStoredCustomRoles();
        const updatedRoles = [...getResolvedSystemRoles(), ...customRoles];
        set({ roles: updatedRoles, loaded: true });

        const updated = updatedRoles.find((r) => r.id === roleId);
        return {
          success: true,
          message: `Permissions updated for "${updated?.name ?? "System Role"}".`,
          role: updated,
        };
      }

      const customRoles = readStoredCustomRoles();
      const idx = customRoles.findIndex((r) => r.id === roleId);
      if (idx === -1) {
        return {
          success: false,
          message: "Role record not found.",
        };
      }

      const updatedRole: RoleRecord = {
        ...customRoles[idx],
        permissions: sanitized,
        updatedAt: new Date().toISOString(),
      };
      const updatedCustom = [...customRoles];
      updatedCustom[idx] = updatedRole;
      writeStoredCustomRoles(updatedCustom);

      set({
        roles: [...getResolvedSystemRoles(), ...updatedCustom],
        loaded: true,
      });

      return {
        success: true,
        message: `Permissions updated for "${updatedRole.name}".`,
        role: updatedRole,
      };
    },

    resetRolePermissions: (roleId: string) => {
      const isSystemRole = SYSTEM_ROLES.some((r) => r.id === roleId);

      if (isSystemRole) {
        const map = readSystemRolePermissionsMap();
        delete map[roleId];
        writeSystemRolePermissionsMap(map);

        const customRoles = readStoredCustomRoles();
        const updatedRoles = [...getResolvedSystemRoles(), ...customRoles];
        set({ roles: updatedRoles, loaded: true });

        const updated = updatedRoles.find((r) => r.id === roleId);
        return {
          success: true,
          message: `Permissions reset to defaults for "${updated?.name ?? "System Role"}".`,
          role: updated,
        };
      }

      // Custom roles reset to empty permissions (safe default deny)
      const customRoles = readStoredCustomRoles();
      const idx = customRoles.findIndex((r) => r.id === roleId);
      if (idx === -1) {
        return {
          success: false,
          message: "Role record not found.",
        };
      }

      const updatedRole: RoleRecord = {
        ...customRoles[idx],
        permissions: [],
        updatedAt: new Date().toISOString(),
      };
      const updatedCustom = [...customRoles];
      updatedCustom[idx] = updatedRole;
      writeStoredCustomRoles(updatedCustom);

      set({
        roles: [...getResolvedSystemRoles(), ...updatedCustom],
        loaded: true,
      });

      return {
        success: true,
        message: `Permissions cleared for "${updatedRole.name}".`,
        role: updatedRole,
      };
    },

    updateMaxCustomRolesLimit: (limit: number) => {
      if (useAuthStore.getState().user?.accountType !== "super_admin") {
        return {
          success: false,
          message: "Permission denied: only Super Admin can update installation limits.",
        };
      }
      if (!Number.isInteger(limit) || limit < 1) {
        return {
          success: false,
          message:
            "Maximum custom roles limit must be a positive whole number (at least 1).",
        };
      }

      const saved = writeInstallationCustomRolesLimit(limit);
      set({ maxCustomRolesLimit: saved.maxCustomRoles });

      return {
        success: true,
        message: `Maximum custom roles limit updated to ${saved.maxCustomRoles}.`,
      };
    },
  })
);
