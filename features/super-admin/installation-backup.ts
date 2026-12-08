import { sanitizeFeatureConfig } from "@/features/features/feature-storage";
import type { StoredFeatureConfig } from "@/features/features/feature-controls.types";
import {
  sanitizeRolePermissions,
  type RolePermission,
} from "@/features/permissions/permission-catalog";
import type { RoleRecord } from "@/features/roles/role-management.types";
import {
  SYSTEM_ROLES,
  readStoredCustomRoles,
  readSystemRolePermissionsMap,
  writeStoredCustomRoles,
  writeSystemRolePermissionsMap,
} from "@/features/roles/role-storage";
import type {
  InstallationUserLimitConfig,
  StaffUserView,
} from "@/features/users/user-management.types";
import {
  readInstallationUserLimit,
  readStoredStaffUsers,
  toStaffUserView,
  writeInstallationCustomRolesLimit,
  writeInstallationUserLimit,
} from "@/features/users/user-storage";
import {
  readStoredInstallationSettings,
  sanitizeInstallationSettings,
  writeStoredInstallationSettings,
} from "@/features/super-admin/installation-settings-storage";
import type { InstallationSettingsConfig } from "@/features/super-admin/installation-settings.types";
import { readStoredFeatureConfig, writeStoredFeatureConfig } from "@/features/features/feature-storage";
import { useAuthStore } from "@/stores/auth.store";
import { useFeatureControlsStore } from "@/stores/feature-controls.store";
import { useInstallationSettingsStore } from "@/stores/installation-settings.store";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { useUserManagementStore } from "@/stores/user-management.store";

export const PRE_RESTORE_SNAPSHOT_KEY = "everykadai-pre-restore-backup";

export interface InstallationBackupPayload {
  backupVersion: 1;
  exportedAt: string;
  deploymentType: "Single Restaurant Installation";
  installationSettings: InstallationSettingsConfig;
  installationLimits: InstallationUserLimitConfig;
  installationFeatures: StoredFeatureConfig;
  customRoles: RoleRecord[];
  systemRolePermissions: Record<string, RolePermission[]>;
  /** Safe user summary without password hashes, salts, or secrets */
  staffUsers: StaffUserView[];
}

export interface BackupPreviewSummary {
  installationName: string;
  exportedAt: string;
  customRolesCount: number;
  maxStaffUsers: number;
  maxCustomRoles: number;
  enabledFeaturesCount: number;
  staffUsersInSnapshot: number;
}

export type BackupParseResult =
  | {
      valid: true;
      backup: InstallationBackupPayload;
      preview: BackupPreviewSummary;
    }
  | {
      valid: false;
      message: string;
    };

export function buildInstallationBackup(): InstallationBackupPayload {
  return {
    backupVersion: 1,
    exportedAt: new Date().toISOString(),
    deploymentType: "Single Restaurant Installation",
    installationSettings: readStoredInstallationSettings(),
    installationLimits: readInstallationUserLimit(),
    installationFeatures: readStoredFeatureConfig(),
    customRoles: readStoredCustomRoles(),
    systemRolePermissions: readSystemRolePermissionsMap(),
    staffUsers: readStoredStaffUsers().map(toStaffUserView),
  };
}

export function downloadInstallationBackup(): boolean {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return false;
  }

  try {
    const payload = buildInstallationBackup();
    const json = JSON.stringify(payload, null, 2);
    const blob = new Blob([json], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const dateStamp = new Date().toISOString().slice(0, 10);

    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `everykadai-installation-backup-${dateStamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    return true;
  } catch {
    return false;
  }
}

export function parseAndValidateBackup(rawJson: string): BackupParseResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return {
      valid: false,
      message: "Invalid JSON file. Please select a valid EveryKadai backup.",
    };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { valid: false, message: "Backup file has an invalid root format." };
  }

  const candidate = parsed as Partial<InstallationBackupPayload>;
  if (candidate.backupVersion !== 1) {
    return {
      valid: false,
      message: "Unsupported or missing backup version (expected version 1).",
    };
  }

  if (candidate.deploymentType !== "Single Restaurant Installation") {
    return {
      valid: false,
      message: "Incompatible backup deployment type.",
    };
  }

  if (
    !candidate.installationSettings ||
    typeof candidate.installationSettings !== "object" ||
    !candidate.installationLimits ||
    typeof candidate.installationLimits !== "object" ||
    !candidate.installationFeatures ||
    typeof candidate.installationFeatures !== "object" ||
    !Array.isArray(candidate.customRoles)
  ) {
    return {
      valid: false,
      message: "Backup file is missing required installation configuration sections.",
    };
  }

  // Validate limits
  const maxStaffUsers = candidate.installationLimits.maxStaffUsers;
  const maxCustomRoles = candidate.installationLimits.maxCustomRoles;
  if (
    typeof maxStaffUsers !== "number" ||
    !Number.isInteger(maxStaffUsers) ||
    maxStaffUsers < 1 ||
    typeof maxCustomRoles !== "number" ||
    !Number.isInteger(maxCustomRoles) ||
    maxCustomRoles < 1
  ) {
    return {
      valid: false,
      message: "Backup contains invalid installation usage limits.",
    };
  }

  // Sanitize settings, features, custom roles, and system role permissions
  const currentSettings = readStoredInstallationSettings();
  const sanitizedSettings = sanitizeInstallationSettings(
    candidate.installationSettings,
    currentSettings
  );
  const sanitizedFeatures = sanitizeFeatureConfig(candidate.installationFeatures);

  const sanitizedCustomRoles: RoleRecord[] = [];
  const seenRoleIds = new Set<string>(SYSTEM_ROLES.map((r) => r.id));
  const seenRoleNames = new Set<string>(
    SYSTEM_ROLES.map((r) => r.name.toLowerCase())
  );

  for (const r of candidate.customRoles) {
    if (!r || typeof r !== "object") continue;
    const role = r as Partial<RoleRecord>;
    if (
      typeof role.id !== "string" ||
      !role.id.trim() ||
      typeof role.name !== "string" ||
      !role.name.trim()
    ) {
      continue;
    }
    const cleanId = role.id.trim();
    const cleanName = role.name.trim();
    if (
      seenRoleIds.has(cleanId) ||
      seenRoleNames.has(cleanName.toLowerCase()) ||
      cleanName.toLowerCase() === "super admin"
    ) {
      continue;
    }
    seenRoleIds.add(cleanId);
    seenRoleNames.add(cleanName.toLowerCase());
    sanitizedCustomRoles.push({
      id: cleanId,
      name: cleanName,
      description:
        typeof role.description === "string" ? role.description.trim() : "",
      type: "Custom",
      isSystem: false,
      permissions: sanitizeRolePermissions(role.permissions),
      createdAt:
        typeof role.createdAt === "string"
          ? role.createdAt
          : new Date().toISOString(),
      updatedAt:
        typeof role.updatedAt === "string"
          ? role.updatedAt
          : new Date().toISOString(),
    });
  }

  const sanitizedSysPerms: Record<string, RolePermission[]> = {};
  if (
    candidate.systemRolePermissions &&
    typeof candidate.systemRolePermissions === "object" &&
    !Array.isArray(candidate.systemRolePermissions)
  ) {
    for (const sys of SYSTEM_ROLES) {
      if (
        Object.prototype.hasOwnProperty.call(
          candidate.systemRolePermissions,
          sys.id
        )
      ) {
        sanitizedSysPerms[sys.id] = sanitizeRolePermissions(
          candidate.systemRolePermissions[sys.id]
        );
      }
    }
  }

  const enabledFeaturesCount = Object.values(sanitizedFeatures.features).filter(
    (f) => f.enabled
  ).length;

  const validatedBackup: InstallationBackupPayload = {
    backupVersion: 1,
    exportedAt:
      typeof candidate.exportedAt === "string"
        ? candidate.exportedAt
        : new Date().toISOString(),
    deploymentType: "Single Restaurant Installation",
    installationSettings: sanitizedSettings,
    installationLimits: {
      maxStaffUsers,
      maxCustomRoles,
      updatedAt: new Date().toISOString(),
    },
    installationFeatures: sanitizedFeatures,
    customRoles: sanitizedCustomRoles,
    systemRolePermissions: sanitizedSysPerms,
    staffUsers: Array.isArray(candidate.staffUsers) ? candidate.staffUsers : [],
  };

  return {
    valid: true,
    backup: validatedBackup,
    preview: {
      installationName: sanitizedSettings.installation.installationName,
      exportedAt: validatedBackup.exportedAt,
      customRolesCount: sanitizedCustomRoles.length,
      maxStaffUsers,
      maxCustomRoles,
      enabledFeaturesCount,
      staffUsersInSnapshot: validatedBackup.staffUsers.length,
    },
  };
}

export function applyInstallationBackup(
  backup: InstallationBackupPayload
): { success: boolean; message: string } {
  if (useAuthStore.getState().user?.accountType !== "super_admin") {
    return {
      success: false,
      message: "Permission denied: only Super Admin can restore backups.",
    };
  }

  try {
    // Save current state snapshot before overwriting
    if (typeof window !== "undefined" && typeof sessionStorage !== "undefined") {
      const preRestore = buildInstallationBackup();
      sessionStorage.setItem(
        PRE_RESTORE_SNAPSHOT_KEY,
        JSON.stringify(preRestore)
      );
    }

    writeStoredInstallationSettings(backup.installationSettings);
    writeInstallationUserLimit(backup.installationLimits.maxStaffUsers);
    writeInstallationCustomRolesLimit(backup.installationLimits.maxCustomRoles);
    writeStoredFeatureConfig(backup.installationFeatures);
    writeStoredCustomRoles(backup.customRoles);
    writeSystemRolePermissionsMap(backup.systemRolePermissions);

    // Refresh all centralized stores
    useInstallationSettingsStore.getState().loadSettings();
    useFeatureControlsStore.getState().loadFeatures();
    useRoleManagementStore.getState().loadRoles();
    useUserManagementStore.getState().loadUsers();

    return {
      success: true,
      message:
        "Installation configuration restored successfully. Existing staff user credentials were preserved.",
    };
  } catch (e) {
    console.error("Error restoring installation backup:", e);
    return {
      success: false,
      message: "Failed to restore installation backup.",
    };
  }
}
