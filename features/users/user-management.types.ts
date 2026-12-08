export const EXISTING_STAFF_ROLES = [
  "Restaurant Owner",
  "Manager",
  "Cashier",
  "Accountant",
] as const;

export type StaffRoleName = string;

export type StaffAccountStatus = "Active" | "Inactive";

export interface PasswordCredential {
  algorithm: "pbkdf2-sha256" | "sha256-salted";
  salt: string;
  hash: string;
  iterations?: number;
}

export interface StoredStaffUser {
  id: string;
  fullName: string;
  username: string;
  mobile?: string;
  /** Stable role ID referencing either a system role or a custom role */
  roleId: string;
  /** Resolved role display name (kept for compatibility and fallback) */
  role: StaffRoleName;
  status: StaffAccountStatus;
  passwordCredential: PasswordCredential;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string | null;
}

/**
 * Safe public projection of a staff user — never includes password hashes or salts.
 */
export type StaffUserView = Omit<StoredStaffUser, "passwordCredential">;

export interface InstallationUserLimitConfig {
  maxStaffUsers: number;
  maxCustomRoles: number;
  updatedAt: string;
}

export interface CreateStaffUserInput {
  fullName: string;
  username: string;
  password: string;
  confirmPassword: string;
  mobile?: string;
  roleId: string;
  status: StaffAccountStatus;
}

export interface UpdateStaffUserInput {
  fullName: string;
  username: string;
  mobile?: string;
  roleId: string;
  status: StaffAccountStatus;
}
