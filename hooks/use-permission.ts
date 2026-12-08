"use client";

import { useEffect } from "react";
import {
  canAccessRoute,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from "@/features/permissions/permission-utils";
import { useAuthStore } from "@/stores/auth.store";
import { useFeatureControlsStore } from "@/stores/feature-controls.store";
import { useRoleManagementStore } from "@/stores/role-management.store";

export function usePermission(permission: string): boolean {
  const user = useAuthStore((s) => s.user);
  const roles = useRoleManagementStore((s) => s.roles);
  const rolesLoaded = useRoleManagementStore((s) => s.loaded);
  const loadRoles = useRoleManagementStore((s) => s.loadRoles);
  const featureConfig = useFeatureControlsStore((s) => s.config);
  const featuresLoaded = useFeatureControlsStore((s) => s.loaded);
  const loadFeatures = useFeatureControlsStore((s) => s.loadFeatures);

  useEffect(() => {
    if (!rolesLoaded) {
      loadRoles();
    }
    if (!featuresLoaded) {
      loadFeatures();
    }
  }, [rolesLoaded, loadRoles, featuresLoaded, loadFeatures]);

  return hasPermission(user, permission, roles, featureConfig);
}

export function usePermissionHelpers() {
  const user = useAuthStore((s) => s.user);
  const roles = useRoleManagementStore((s) => s.roles);
  const rolesLoaded = useRoleManagementStore((s) => s.loaded);
  const loadRoles = useRoleManagementStore((s) => s.loadRoles);
  const featureConfig = useFeatureControlsStore((s) => s.config);
  const featuresLoaded = useFeatureControlsStore((s) => s.loaded);
  const loadFeatures = useFeatureControlsStore((s) => s.loadFeatures);

  useEffect(() => {
    if (!rolesLoaded) {
      loadRoles();
    }
    if (!featuresLoaded) {
      loadFeatures();
    }
  }, [rolesLoaded, loadRoles, featuresLoaded, loadFeatures]);

  return {
    user,
    roles,
    featureConfig,
    can: (permission: string) =>
      hasPermission(user, permission, roles, featureConfig),
    canAny: (permissions: string[]) =>
      hasAnyPermission(user, permissions, roles, featureConfig),
    canAll: (permissions: string[]) =>
      hasAllPermissions(user, permissions, roles, featureConfig),
    canAccess: (pathname: string) =>
      canAccessRoute(user, pathname, roles, featureConfig),
  };
}
