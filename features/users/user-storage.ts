import { isSuperAdminIdentifier } from "@/src/config/superAdminConfig";
import {
  resolveRoleIdFromLegacyName,
  resolveRoleName,
} from "@/features/roles/role-storage";
import type {
  InstallationUserLimitConfig,
  StaffAccountStatus,
  StaffUserView,
  StoredStaffUser,
} from "./user-management.types";

export const STAFF_USERS_STORAGE_KEY = "everykadai-staff-users";
export const INSTALLATION_LIMITS_STORAGE_KEY = "everykadai-installation-limits";
export const DEFAULT_MAX_STAFF_USERS = 25;
export const DEFAULT_MAX_CUSTOM_ROLES = 8;

function isValidStatus(value: unknown): value is StaffAccountStatus {
  return value === "Active" || value === "Inactive";
}

function sanitizeStoredUser(raw: unknown): StoredStaffUser | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<StoredStaffUser>;

  if (
    typeof candidate.id !== "string" ||
    !candidate.id.trim() ||
    typeof candidate.fullName !== "string" ||
    !candidate.fullName.trim() ||
    typeof candidate.username !== "string" ||
    !candidate.username.trim() ||
    !candidate.passwordCredential ||
    typeof candidate.passwordCredential.hash !== "string" ||
    typeof candidate.passwordCredential.salt !== "string"
  ) {
    return null;
  }

  // Never allow Super Admin identity inside staff user storage
  if (isSuperAdminIdentifier(candidate.username)) {
    return null;
  }

  // Preserve explicit roleId on modern records so deleted/invalid roles are not silently reassigned;
  // only migrate legacy Phase 03 records that lack a roleId.
  const hasExplicitRoleId =
    typeof candidate.roleId === "string" && candidate.roleId.trim().length > 0;
  const resolvedRoleId = hasExplicitRoleId
    ? candidate.roleId!.trim()
    : resolveRoleIdFromLegacyName(candidate.role);
  const resolvedRoleName = resolveRoleName(resolvedRoleId, candidate.role);

  return {
    id: candidate.id,
    fullName: candidate.fullName.trim(),
    username: candidate.username.trim(),
    mobile:
      typeof candidate.mobile === "string" && candidate.mobile.trim()
        ? candidate.mobile.trim()
        : undefined,
    roleId: resolvedRoleId,
    role: resolvedRoleName,
    status: isValidStatus(candidate.status) ? candidate.status : "Active",
    passwordCredential: candidate.passwordCredential,
    createdAt:
      typeof candidate.createdAt === "string"
        ? candidate.createdAt
        : new Date().toISOString(),
    updatedAt:
      typeof candidate.updatedAt === "string"
        ? candidate.updatedAt
        : new Date().toISOString(),
    lastLoginAt:
      typeof candidate.lastLoginAt === "string" ? candidate.lastLoginAt : null,
  };
}

export function toStaffUserView(user: StoredStaffUser): StaffUserView {
  const resolvedRoleName = resolveRoleName(user.roleId, user.role);
  // Explicitly omit passwordCredential so hashes/salts never leak into UI or session
  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username,
    mobile: user.mobile,
    roleId: user.roleId,
    role: resolvedRoleName,
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export function readStoredStaffUsers(): StoredStaffUser[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STAFF_USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeStoredUser)
      .filter((u): u is StoredStaffUser => u !== null);
  } catch (e) {
    console.error("Error reading staff users from storage:", e);
    return [];
  }
}

export function writeStoredStaffUsers(users: StoredStaffUser[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STAFF_USERS_STORAGE_KEY, JSON.stringify(users));
  } catch (e) {
    console.error("Error writing staff users to storage:", e);
  }
}

export function findStoredStaffUserByUsername(
  username: string
): StoredStaffUser | null {
  const clean = username.trim().toLowerCase();
  if (!clean) return null;
  const users = readStoredStaffUsers();
  return users.find((u) => u.username.toLowerCase() === clean) ?? null;
}

export function touchStaffUserLastLogin(userId: string): StoredStaffUser | null {
  const users = readStoredStaffUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx === -1) return null;

  const now = new Date().toISOString();
  const updated: StoredStaffUser = {
    ...users[idx],
    lastLoginAt: now,
    updatedAt: now,
  };
  users[idx] = updated;
  writeStoredStaffUsers(users);
  return updated;
}

export function readInstallationUserLimit(): InstallationUserLimitConfig {
  if (typeof window === "undefined") {
    return {
      maxStaffUsers: DEFAULT_MAX_STAFF_USERS,
      maxCustomRoles: DEFAULT_MAX_CUSTOM_ROLES,
      updatedAt: new Date(0).toISOString(),
    };
  }

  try {
    const raw = localStorage.getItem(INSTALLATION_LIMITS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<InstallationUserLimitConfig>;
      const maxStaffUsers =
        typeof parsed.maxStaffUsers === "number" &&
        Number.isInteger(parsed.maxStaffUsers) &&
        parsed.maxStaffUsers >= 1
          ? parsed.maxStaffUsers
          : DEFAULT_MAX_STAFF_USERS;

      const maxCustomRoles =
        typeof parsed.maxCustomRoles === "number" &&
        Number.isInteger(parsed.maxCustomRoles) &&
        parsed.maxCustomRoles >= 1
          ? parsed.maxCustomRoles
          : DEFAULT_MAX_CUSTOM_ROLES;

      return {
        maxStaffUsers,
        maxCustomRoles,
        updatedAt:
          typeof parsed.updatedAt === "string"
            ? parsed.updatedAt
            : new Date().toISOString(),
      };
    }
  } catch (e) {
    console.error("Error reading installation limits:", e);
  }

  return {
    maxStaffUsers: DEFAULT_MAX_STAFF_USERS,
    maxCustomRoles: DEFAULT_MAX_CUSTOM_ROLES,
    updatedAt: new Date().toISOString(),
  };
}

function writeInstallationLimits(
  partial: Partial<InstallationUserLimitConfig>
): InstallationUserLimitConfig {
  const current = readInstallationUserLimit();
  const config: InstallationUserLimitConfig = {
    maxStaffUsers: partial.maxStaffUsers ?? current.maxStaffUsers,
    maxCustomRoles: partial.maxCustomRoles ?? current.maxCustomRoles,
    updatedAt: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(
        INSTALLATION_LIMITS_STORAGE_KEY,
        JSON.stringify(config)
      );
    } catch (e) {
      console.error("Error writing installation limits:", e);
    }
  }
  return config;
}

export function writeInstallationUserLimit(
  maxStaffUsers: number
): InstallationUserLimitConfig {
  return writeInstallationLimits({ maxStaffUsers });
}

export function writeInstallationCustomRolesLimit(
  maxCustomRoles: number
): InstallationUserLimitConfig {
  return writeInstallationLimits({ maxCustomRoles });
}
