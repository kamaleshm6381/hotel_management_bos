import type { AuthUser } from "@/features/auth/auth.types";
import {
  getFeatureForPermissionPage,
  getFeatureForRoute,
} from "@/features/features/feature-catalog";
import type {
  FeatureId,
  StoredFeatureConfig,
} from "@/features/features/feature-controls.types";
import { isFeatureEnabledInStorage } from "@/features/features/feature-storage";
import {
  PERMISSION_CATALOG,
  type PermissionAction,
  type RolePermission,
} from "@/features/permissions/permission-catalog";
import type { RoleRecord } from "@/features/roles/role-management.types";
import { findRoleById, getAllAvailableRoles } from "@/features/roles/role-storage";
import { useAuthStore } from "@/stores/auth.store";

function parsePermissionKey(
  permission: string
): { pageId: string; action: PermissionAction } | null {
  const parts = permission.split(".");
  if (parts.length !== 2) return null;
  return { pageId: parts[0], action: parts[1] as PermissionAction };
}

export function isFeatureEnabled(
  featureId: FeatureId,
  featureConfig?: StoredFeatureConfig
): boolean {
  return isFeatureEnabledInStorage(featureId, featureConfig);
}

export function isRouteDisabledBySuperAdmin(
  pathname: string,
  featureConfig?: StoredFeatureConfig
): boolean {
  const featureId = getFeatureForRoute(pathname);
  if (!featureId) return false;
  return !isFeatureEnabled(featureId, featureConfig);
}

export function getRolePermissions(
  roleId?: string | null,
  rolesList?: RoleRecord[]
): RolePermission[] {
  if (!roleId) return [];
  const role = rolesList
    ? rolesList.find((r) => r.id === roleId) ?? null
    : findRoleById(roleId);

  if (!role || !Array.isArray(role.permissions)) {
    return [];
  }
  return role.permissions;
}

export function hasPermission(
  user: AuthUser | null | undefined,
  permission: string,
  rolesList?: RoleRecord[],
  featureConfig?: StoredFeatureConfig
): boolean {
  if (!user) return false;

  // Super Admin is separate from restaurant staff and has unrestricted platform control
  if (user.accountType === "super_admin") {
    return true;
  }

  const parsed = parsePermissionKey(permission);
  if (!parsed) return false;

  // 1. Super Admin feature availability overrides all role permissions
  const parentFeature = getFeatureForPermissionPage(parsed.pageId);
  if (parentFeature && !isFeatureEnabled(parentFeature, featureConfig)) {
    return false;
  }

  // 2. Assigned role permissions
  const rolePermissions = getRolePermissions(user.roleId, rolesList);
  const pageEntry = rolePermissions.find((p) => p.pageId === parsed.pageId);
  if (!pageEntry) return false;

  // 3. Default deny unless explicitly granted
  return pageEntry.actions.includes(parsed.action);
}

export function hasAnyPermission(
  user: AuthUser | null | undefined,
  permissions: string[],
  rolesList?: RoleRecord[],
  featureConfig?: StoredFeatureConfig
): boolean {
  if (!user || permissions.length === 0) return false;
  return permissions.some((perm) =>
    hasPermission(user, perm, rolesList, featureConfig)
  );
}

export function hasAllPermissions(
  user: AuthUser | null | undefined,
  permissions: string[],
  rolesList?: RoleRecord[],
  featureConfig?: StoredFeatureConfig
): boolean {
  if (!user || permissions.length === 0) return false;
  return permissions.every((perm) =>
    hasPermission(user, perm, rolesList, featureConfig)
  );
}

export function getRequiredPermissionForRoute(pathname: string): string | null {
  if (pathname === "/login") return null;

  // Compatibility aliases for legacy paths that redirect to canonical routes
  if (pathname === "/") return "overview.view";
  if (pathname === "/history" || pathname.startsWith("/history/")) {
    return "history.view";
  }
  if (
    pathname === "/settings/users" ||
    pathname.startsWith("/settings/users/")
  ) {
    return "staff.view";
  }

  // Match more specific routes first
  const sorted = [...PERMISSION_CATALOG].sort(
    (a, b) => b.route.length - a.route.length
  );

  for (const entry of sorted) {
    if (entry.exact) {
      if (pathname === entry.route) return `${entry.pageId}.view`;
    } else if (
      pathname === entry.route ||
      pathname.startsWith(`${entry.route}/`)
    ) {
      return `${entry.pageId}.view`;
    }
  }

  return null;
}

export function canAccessRoute(
  user: AuthUser | null | undefined,
  pathname: string,
  rolesList?: RoleRecord[],
  featureConfig?: StoredFeatureConfig
): boolean {
  if (pathname === "/login") return true;
  if (!user) return false;

  const isSuperAdminRoute =
    pathname === "/super-admin" || pathname.startsWith("/super-admin/");

  if (isSuperAdminRoute) {
    return user.accountType === "super_admin";
  }

  if (user.accountType === "super_admin") {
    return true;
  }

  // 1. Super Admin feature availability check for the route
  if (isRouteDisabledBySuperAdmin(pathname, featureConfig)) {
    return false;
  }

  // 2. Role-based route view permission check
  const requiredPermission = getRequiredPermissionForRoute(pathname);
  if (!requiredPermission) {
    return false;
  }

  return hasPermission(user, requiredPermission, rolesList, featureConfig);
}

export function getDefaultPermittedRoute(
  user: AuthUser | null | undefined,
  rolesList?: RoleRecord[],
  featureConfig?: StoredFeatureConfig
): string | null {
  if (!user) return "/login";
  if (user.accountType === "super_admin") return "/super-admin";

  const availableRoles = rolesList ?? getAllAvailableRoles();
  const preferredOrder = [
    "/overview",
    "/pos",
    "/bills",
    "/menu",
    "/inventory",
    "/reports",
    "/notifications",
    "/settings",
    "/users",
  ];

  for (const route of preferredOrder) {
    if (canAccessRoute(user, route, availableRoles, featureConfig)) {
      return route;
    }
  }

  return null;
}

/**
 * Imperative permission check for Zustand stores and non-React action handlers.
 */
export function checkCurrentUserPermission(permission: string): boolean {
  const user = useAuthStore.getState().user;
  return hasPermission(user, permission);
}
