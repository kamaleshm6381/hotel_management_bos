import { create } from "zustand";
import {
  isSuperAdminIdentifier,
  superAdminConfig,
} from "@/src/config/superAdminConfig";
import { checkCurrentUserPermission } from "@/features/permissions/permission-utils";
import { findRoleById } from "@/features/roles/role-storage";
import { useAuthStore } from "@/stores/auth.store";
import {
  ACCOUNT_REVOKED_MESSAGE,
  clearDeletedUsernameMarker,
  markUserSessionRevoked,
} from "@/features/auth/session-revocation";
import { hashStaffPassword } from "@/features/users/user-crypto";
import {
  DEFAULT_MAX_STAFF_USERS,
  readInstallationUserLimit,
  readStoredStaffUsers,
  toStaffUserView,
  writeInstallationUserLimit,
  writeStoredStaffUsers,
} from "@/features/users/user-storage";
import type {
  CreateStaffUserInput,
  StaffAccountStatus,
  StaffUserView,
  StoredStaffUser,
  UpdateStaffUserInput,
} from "@/features/users/user-management.types";

interface UserActionResult {
  success: boolean;
  message: string;
  user?: StaffUserView;
}

interface UserManagementState {
  users: StaffUserView[];
  maxUsersLimit: number;
  loaded: boolean;
  loadUsers: () => void;
  createUser: (input: CreateStaffUserInput) => Promise<UserActionResult>;
  updateUser: (id: string, input: UpdateStaffUserInput) => UserActionResult;
  setUserStatus: (id: string, status: StaffAccountStatus) => UserActionResult;
  deleteUser: (id: string) => UserActionResult;
  updateMaxUsersLimit: (limit: number) => UserActionResult;
}

function generateStaffUserId(): string {
  if (typeof globalThis !== "undefined" && globalThis.crypto?.randomUUID) {
    return `staff-${globalThis.crypto.randomUUID()}`;
  }
  return `staff-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function clearMatchingBrowserSession(userId: string): void {
  if (typeof window !== "undefined") {
    try {
      const rawSession =
        localStorage.getItem("hotel-billing-auth-user") ??
        sessionStorage.getItem("hotel-billing-auth-user");
      if (rawSession) {
        const parsedSession = JSON.parse(rawSession) as {
          id?: string;
          accountType?: string;
        };
        if (
          parsedSession?.id === userId &&
          parsedSession?.accountType !== "super_admin"
        ) {
          localStorage.removeItem("hotel-billing-auth-user");
          sessionStorage.removeItem("hotel-billing-auth-user");
        }
      }
    } catch {
      // Ignore malformed session storage during cleanup
    }
  }

  const currentAuth = useAuthStore.getState().user;
  if (
    currentAuth &&
    currentAuth.id === userId &&
    currentAuth.accountType !== "super_admin"
  ) {
    useAuthStore.setState({
      user: null,
      revocationNotice: ACCOUNT_REVOKED_MESSAGE,
    });
  }
}

export const useUserManagementStore = create<UserManagementState>(
  (set, get) => ({
    users: [],
    maxUsersLimit: DEFAULT_MAX_STAFF_USERS,
    loaded: false,

    loadUsers: () => {
      if (typeof window === "undefined") return;
      const storedUsers = readStoredStaffUsers();
      const limitConfig = readInstallationUserLimit();
      set({
        users: storedUsers.map(toStaffUserView),
        maxUsersLimit: limitConfig.maxStaffUsers,
        loaded: true,
      });
    },

    createUser: async (input: CreateStaffUserInput) => {
      if (!checkCurrentUserPermission("staff.create")) {
        return {
          success: false,
          message: "Permission denied: you do not have permission to create staff users.",
        };
      }

      if (!get().loaded) {
        get().loadUsers();
      }

      const currentStored = readStoredStaffUsers();
      const currentLimit = readInstallationUserLimit().maxStaffUsers;

      if (currentStored.length >= currentLimit) {
        return {
          success: false,
          message: `Staff user limit reached (${currentLimit} maximum). Increase the installation limit or deactivate unused accounts.`,
        };
      }

      const cleanFullName = input.fullName.trim();
      const cleanUsername = input.username.trim();
      const cleanMobile = input.mobile?.trim() || undefined;

      if (!cleanFullName || !cleanUsername || !input.password) {
        return {
          success: false,
          message: "Full name, username, and password are required.",
        };
      }

      if (input.password !== input.confirmPassword) {
        return {
          success: false,
          message: "Password and confirm password do not match.",
        };
      }

      if (isSuperAdminIdentifier(cleanUsername)) {
        return {
          success: false,
          message:
            "This username is reserved for the installation Super Admin and cannot be assigned to staff.",
        };
      }

      const duplicate = currentStored.some(
        (u) => u.username.toLowerCase() === cleanUsername.toLowerCase()
      );
      if (duplicate) {
        return {
          success: false,
          message: `Username "${cleanUsername}" already exists. Please choose another username.`,
        };
      }

      const assignedRole = findRoleById(input.roleId);
      if (!assignedRole) {
        return {
          success: false,
          message: "Selected role is invalid or no longer exists.",
        };
      }

      const passwordCredential = await hashStaffPassword(input.password);
      const now = new Date().toISOString();

      const newUser: StoredStaffUser = {
        id: generateStaffUserId(),
        fullName: cleanFullName,
        username: cleanUsername,
        mobile: cleanMobile,
        roleId: assignedRole.id,
        role: assignedRole.name,
        status: input.status,
        passwordCredential,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: null,
      };

      const updatedStored = [newUser, ...currentStored];
      writeStoredStaffUsers(updatedStored);
      clearDeletedUsernameMarker(cleanUsername);

      const userView = toStaffUserView(newUser);
      set({
        users: updatedStored.map(toStaffUserView),
        maxUsersLimit: currentLimit,
        loaded: true,
      });

      return {
        success: true,
        message: `Staff user "${userView.fullName}" created successfully.`,
        user: userView,
      };
    },

    updateUser: (id: string, input: UpdateStaffUserInput) => {
      if (!checkCurrentUserPermission("staff.edit")) {
        return {
          success: false,
          message: "Permission denied: you do not have permission to edit staff users.",
        };
      }

      const currentStored = readStoredStaffUsers();
      const idx = currentStored.findIndex((u) => u.id === id);
      if (idx === -1) {
        return {
          success: false,
          message: "Staff user record not found.",
        };
      }

      const cleanFullName = input.fullName.trim();
      const cleanUsername = input.username.trim();
      const cleanMobile = input.mobile?.trim() || undefined;

      if (!cleanFullName || !cleanUsername) {
        return {
          success: false,
          message: "Full name and username are required.",
        };
      }

      if (isSuperAdminIdentifier(cleanUsername)) {
        return {
          success: false,
          message:
            "This username is reserved for the installation Super Admin.",
        };
      }

      const duplicate = currentStored.some(
        (u) =>
          u.id !== id && u.username.toLowerCase() === cleanUsername.toLowerCase()
      );
      if (duplicate) {
        return {
          success: false,
          message: `Username "${cleanUsername}" is already used by another staff account.`,
        };
      }

      const assignedRole = findRoleById(input.roleId);
      if (!assignedRole) {
        return {
          success: false,
          message: "Selected role is invalid or no longer exists.",
        };
      }

      const updatedUser: StoredStaffUser = {
        ...currentStored[idx],
        fullName: cleanFullName,
        username: cleanUsername,
        mobile: cleanMobile,
        roleId: assignedRole.id,
        role: assignedRole.name,
        status: input.status,
        updatedAt: new Date().toISOString(),
      };

      const updatedStored = [...currentStored];
      updatedStored[idx] = updatedUser;
      writeStoredStaffUsers(updatedStored);

      if (input.status === "Inactive") {
        markUserSessionRevoked(id);
        clearMatchingBrowserSession(id);
      }

      const userView = toStaffUserView(updatedUser);
      set({
        users: updatedStored.map(toStaffUserView),
      });

      return {
        success: true,
        message: `Updated "${userView.fullName}" successfully.`,
        user: userView,
      };
    },

    setUserStatus: (id: string, status: StaffAccountStatus) => {
      if (!checkCurrentUserPermission("staff.deactivate")) {
        return {
          success: false,
          message: "Permission denied: you do not have permission to change staff account status.",
        };
      }

      const currentStored = readStoredStaffUsers();
      const idx = currentStored.findIndex((u) => u.id === id);
      if (idx === -1) {
        return {
          success: false,
          message: "Staff user record not found.",
        };
      }

      const updatedUser: StoredStaffUser = {
        ...currentStored[idx],
        status,
        updatedAt: new Date().toISOString(),
      };

      const updatedStored = [...currentStored];
      updatedStored[idx] = updatedUser;
      writeStoredStaffUsers(updatedStored);

      if (status === "Inactive") {
        markUserSessionRevoked(id);
        clearMatchingBrowserSession(id);
      }

      const userView = toStaffUserView(updatedUser);
      set({
        users: updatedStored.map(toStaffUserView),
      });

      return {
        success: true,
        message:
          status === "Active"
            ? `"${userView.fullName}" has been activated.`
            : `"${userView.fullName}" has been deactivated.`,
        user: userView,
      };
    },

    deleteUser: (id: string) => {
      const activeAuthUser = useAuthStore.getState().user;
      if (!activeAuthUser || activeAuthUser.accountType !== "super_admin") {
        return {
          success: false,
          message:
            "Permission denied: only Super Admin can permanently delete staff users.",
        };
      }

      const cleanId = id.trim();
      if (!cleanId) {
        return {
          success: false,
          message: "Invalid user identifier.",
        };
      }

      if (activeAuthUser.id === cleanId) {
        return {
          success: false,
          message: "You cannot delete your own active Super Admin account.",
        };
      }

      if (
        cleanId === superAdminConfig.id ||
        isSuperAdminIdentifier(cleanId)
      ) {
        return {
          success: false,
          message:
            "The primary Super Admin system account is protected and cannot be deleted.",
        };
      }

      const currentStored = readStoredStaffUsers();
      const targetUser = currentStored.find((u) => u.id === cleanId);
      if (!targetUser) {
        return {
          success: false,
          message: "Staff user record not found.",
        };
      }

      if (isSuperAdminIdentifier(targetUser.username)) {
        return {
          success: false,
          message: "Protected system accounts cannot be deleted.",
        };
      }

      const updatedStored = currentStored.filter((u) => u.id !== cleanId);
      writeStoredStaffUsers(updatedStored);
      markUserSessionRevoked(cleanId, { deletedUsername: targetUser.username });
      clearMatchingBrowserSession(cleanId);

      const deletedView = toStaffUserView(targetUser);
      set({
        users: updatedStored.map(toStaffUserView),
        loaded: true,
      });

      return {
        success: true,
        message: `Staff user "${deletedView.fullName}" (@${deletedView.username}) has been permanently deleted.`,
        user: deletedView,
      };
    },

    updateMaxUsersLimit: (limit: number) => {
      if (useAuthStore.getState().user?.accountType !== "super_admin") {
        return {
          success: false,
          message: "Permission denied: only Super Admin can update installation limits.",
        };
      }
      if (!Number.isInteger(limit) || limit < 1) {
        return {
          success: false,
          message: "Maximum users limit must be a positive whole number (at least 1).",
        };
      }

      const saved = writeInstallationUserLimit(limit);
      set({ maxUsersLimit: saved.maxStaffUsers });

      return {
        success: true,
        message: `Maximum staff users limit updated to ${saved.maxStaffUsers}.`,
      };
    },
  })
);
