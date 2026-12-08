import {
  SYSTEM_ROLE_DEFAULT_PERMISSIONS,
  sanitizeRolePermissions,
  type RolePermission,
} from "@/features/permissions/permission-catalog";
import type { RoleRecord } from "./role-management.types";

export const CUSTOM_ROLES_STORAGE_KEY = "everykadai-custom-roles";
export const SYSTEM_ROLE_PERMISSIONS_STORAGE_KEY =
  "everykadai-system-role-permissions";

const SYSTEM_EPOCH = "2026-01-01T00:00:00.000Z";

export const SYSTEM_ROLES: RoleRecord[] = [
  {
    id: "role-restaurant-owner",
    name: "Restaurant Owner",
    description:
      "Restaurant administrator with access to operations, settings, and staff management.",
    type: "System",
    isSystem: true,
    permissions: SYSTEM_ROLE_DEFAULT_PERMISSIONS["role-restaurant-owner"] ?? [],
    createdAt: SYSTEM_EPOCH,
    updatedAt: SYSTEM_EPOCH,
  },
  {
    id: "role-manager",
    name: "Manager",
    description:
      "Floor and operations manager overseeing billing, menu, inventory, and reports.",
    type: "System",
    isSystem: true,
    permissions: SYSTEM_ROLE_DEFAULT_PERMISSIONS["role-manager"] ?? [],
    createdAt: SYSTEM_EPOCH,
    updatedAt: SYSTEM_EPOCH,
  },
  {
    id: "role-cashier",
    name: "Cashier",
    description:
      "Counter operator focused on POS billing, bill history, and daily counter operations.",
    type: "System",
    isSystem: true,
    permissions: SYSTEM_ROLE_DEFAULT_PERMISSIONS["role-cashier"] ?? [],
    createdAt: SYSTEM_EPOCH,
    updatedAt: SYSTEM_EPOCH,
  },
  {
    id: "role-accountant",
    name: "Accountant",
    description:
      "Finance staff focused on sales summaries, tax reports, and payment records.",
    type: "System",
    isSystem: true,
    permissions: SYSTEM_ROLE_DEFAULT_PERMISSIONS["role-accountant"] ?? [],
    createdAt: SYSTEM_EPOCH,
    updatedAt: SYSTEM_EPOCH,
  },
];

export function readSystemRolePermissionsMap(): Record<string, RolePermission[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(SYSTEM_ROLE_PERMISSIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }

    const result: Record<string, RolePermission[]> = {};
    for (const sys of SYSTEM_ROLES) {
      if (Object.prototype.hasOwnProperty.call(parsed, sys.id)) {
        result[sys.id] = sanitizeRolePermissions(
          (parsed as Record<string, unknown>)[sys.id]
        );
      }
    }
    return result;
  } catch (e) {
    console.error("Error reading system role permissions:", e);
    return {};
  }
}

export function writeSystemRolePermissionsMap(
  map: Record<string, RolePermission[]>
): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      SYSTEM_ROLE_PERMISSIONS_STORAGE_KEY,
      JSON.stringify(map)
    );
  } catch (e) {
    console.error("Error writing system role permissions:", e);
  }
}

export function getResolvedSystemRoles(): RoleRecord[] {
  const overrides = readSystemRolePermissionsMap();
  return SYSTEM_ROLES.map((sys) => ({
    ...sys,
    permissions: Object.prototype.hasOwnProperty.call(overrides, sys.id)
      ? overrides[sys.id]
      : SYSTEM_ROLE_DEFAULT_PERMISSIONS[sys.id] ?? [],
  }));
}

function sanitizeCustomRole(raw: unknown): RoleRecord | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<RoleRecord>;

  if (
    typeof candidate.id !== "string" ||
    !candidate.id.trim() ||
    typeof candidate.name !== "string" ||
    !candidate.name.trim()
  ) {
    return null;
  }

  // Never allow stored custom roles to spoof a system role ID or Super Admin
  if (SYSTEM_ROLES.some((sys) => sys.id === candidate.id)) {
    return null;
  }
  if (candidate.name.trim().toLowerCase() === "super admin") {
    return null;
  }

  return {
    id: candidate.id.trim(),
    name: candidate.name.trim(),
    description:
      typeof candidate.description === "string"
        ? candidate.description.trim()
        : "",
    type: "Custom",
    isSystem: false,
    // New or migrated custom roles default to empty permissions (default deny)
    permissions: sanitizeRolePermissions(candidate.permissions),
    createdAt:
      typeof candidate.createdAt === "string"
        ? candidate.createdAt
        : new Date().toISOString(),
    updatedAt:
      typeof candidate.updatedAt === "string"
        ? candidate.updatedAt
        : new Date().toISOString(),
  };
}

export function readStoredCustomRoles(): RoleRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(CUSTOM_ROLES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeCustomRole)
      .filter((r): r is RoleRecord => r !== null);
  } catch (e) {
    console.error("Error reading custom roles from storage:", e);
    return [];
  }
}

export function writeStoredCustomRoles(customRoles: RoleRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CUSTOM_ROLES_STORAGE_KEY, JSON.stringify(customRoles));
  } catch (e) {
    console.error("Error writing custom roles to storage:", e);
  }
}

export function getAllAvailableRoles(): RoleRecord[] {
  return [...getResolvedSystemRoles(), ...readStoredCustomRoles()];
}

export function findRoleById(roleId: string): RoleRecord | null {
  const all = getAllAvailableRoles();
  return all.find((r) => r.id === roleId) ?? null;
}

export function resolveRoleIdFromLegacyName(
  roleNameOrId?: string | null
): string {
  if (!roleNameOrId) return "role-cashier";
  const clean = roleNameOrId.trim();
  const all = getAllAvailableRoles();

  const byId = all.find((r) => r.id === clean);
  if (byId) return byId.id;

  const byName = all.find(
    (r) => r.name.toLowerCase() === clean.toLowerCase()
  );
  if (byName) return byName.id;

  return "role-cashier";
}

export function resolveRoleName(
  roleId?: string | null,
  fallbackName?: string | null
): string {
  if (roleId) {
    const found = findRoleById(roleId);
    if (found) return found.name;
  }
  return fallbackName?.trim() || "Cashier";
}
