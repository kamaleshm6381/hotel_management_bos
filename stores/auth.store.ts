import { create } from "zustand";
import {
  superAdminConfig,
  verifySuperAdminCredentials,
} from "@/src/config/superAdminConfig";
import { resolveRoleName } from "@/features/roles/role-storage";
import { verifyStaffPassword } from "@/features/users/user-crypto";
import {
  findStoredStaffUserByUsername,
  readStoredStaffUsers,
  touchStaffUserLastLogin,
} from "@/features/users/user-storage";
import {
  ACCOUNT_REVOKED_MESSAGE,
  isSessionRevokedForUser,
  isUsernameDeleted,
  readSessionRevocations,
} from "@/features/auth/session-revocation";
import type { AuthActionResult, AuthUser } from "@/features/auth/auth.types";

export type {
  AccountType,
  AuthActionResult,
  AuthUser,
} from "@/features/auth/auth.types";

const AUTH_STORAGE_KEY = "hotel-billing-auth-user";

interface AuthState {
  user: AuthUser | null;
  loaded: boolean;
  revocationNotice: string | null;
  loadUser: () => void;
  revalidateSession: () => void;
  clearRevocationNotice: () => void;
  login: (
    username: string,
    password: string,
    rememberMe?: boolean
  ) => Promise<AuthActionResult>;
  logout: () => void;
}

function normalizeStoredUser(raw: unknown): AuthUser | null {
  if (!raw || typeof raw !== "object") return null;
  const candidate = raw as Partial<AuthUser>;
  if (!candidate.id || !candidate.username) return null;

  const accountType =
    candidate.accountType === "super_admin"
      ? "super_admin"
      : "restaurant_user";

  const roleName = candidate.role ? String(candidate.role) : "User";
  const fallbackRoleId =
    accountType === "super_admin"
      ? undefined
      : candidate.roleId
        ? String(candidate.roleId)
        : roleName.toLowerCase() === "admin" ||
            roleName.toLowerCase() === "restaurant owner"
          ? "role-restaurant-owner"
          : "role-cashier";

  return {
    id: String(candidate.id),
    username: String(candidate.username),
    name: candidate.name ? String(candidate.name) : String(candidate.username),
    role: roleName,
    roleId: fallbackRoleId,
    accountType,
    counter: candidate.counter ? String(candidate.counter) : undefined,
    loginAt: candidate.loginAt ? String(candidate.loginAt) : undefined,
    rememberMe:
      typeof candidate.rememberMe === "boolean" ? candidate.rememberMe : true,
  };
}

function persistSessionUser(user: AuthUser, rememberMe: boolean): void {
  if (typeof window === "undefined") return;
  try {
    const serialized = JSON.stringify(user);
    if (rememberMe) {
      localStorage.setItem(AUTH_STORAGE_KEY, serialized);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      sessionStorage.setItem(AUTH_STORAGE_KEY, serialized);
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch (e) {
    console.error("Error persisting auth user:", e);
  }
}

export function getDefaultRedirectForUser(user: AuthUser | null): string {
  if (!user) return "/login";
  return user.accountType === "super_admin" ? "/super-admin" : "/";
}

function clearStoredSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

function validateSessionUser(candidate: AuthUser): {
  valid: boolean;
  user: AuthUser | null;
  revoked: boolean;
} {
  if (candidate.accountType === "super_admin") {
    return { valid: true, user: candidate, revoked: false };
  }

  if (
    isSessionRevokedForUser(
      candidate.id,
      candidate.username,
      candidate.loginAt
    )
  ) {
    return { valid: false, user: null, revoked: true };
  }

  if (candidate.id.startsWith("staff-")) {
    const staffList = readStoredStaffUsers();
    const matchedStaff = staffList.find((u) => u.id === candidate.id);
    if (!matchedStaff || matchedStaff.status !== "Active") {
      return { valid: false, user: null, revoked: true };
    }
    return {
      valid: true,
      user: {
        ...candidate,
        role: resolveRoleName(matchedStaff.roleId, matchedStaff.role),
        roleId: matchedStaff.roleId,
      },
      revoked: false,
    };
  }

  return { valid: true, user: candidate, revoked: false };
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  loaded: false,
  revocationNotice: null,

  clearRevocationNotice: () => {
    if (get().revocationNotice !== null) {
      set({ revocationNotice: null });
    }
  },

  loadUser: () => {
    if (typeof window === "undefined") return;
    try {
      const stored =
        localStorage.getItem(AUTH_STORAGE_KEY) ??
        sessionStorage.getItem(AUTH_STORAGE_KEY);

      if (stored) {
        const parsed = normalizeStoredUser(JSON.parse(stored));
        if (parsed) {
          const check = validateSessionUser(parsed);
          if (!check.valid) {
            clearStoredSession();
            set({
              user: null,
              loaded: true,
              revocationNotice: check.revoked ? ACCOUNT_REVOKED_MESSAGE : null,
            });
            return;
          }

          set({ user: check.user, loaded: true });
          return;
        }
      }
    } catch (e) {
      console.error("Error reading auth state:", e);
    }
    set({ user: null, loaded: true });
  },

  revalidateSession: () => {
    if (typeof window === "undefined") return;
    const current = get().user;
    try {
      const stored =
        localStorage.getItem(AUTH_STORAGE_KEY) ??
        sessionStorage.getItem(AUTH_STORAGE_KEY);

      if (!stored) {
        if (current !== null) {
          const revoked =
            current.accountType === "restaurant_user" &&
            (isSessionRevokedForUser(
              current.id,
              current.username,
              current.loginAt
            ) ||
              (current.id.startsWith("staff-") &&
                !readStoredStaffUsers().some(
                  (u) => u.id === current.id && u.status === "Active"
                )));
          set({
            user: null,
            loaded: true,
            revocationNotice: revoked ? ACCOUNT_REVOKED_MESSAGE : null,
          });
        }
        return;
      }

      const parsed = normalizeStoredUser(JSON.parse(stored));
      if (!parsed) {
        clearStoredSession();
        if (current !== null) {
          set({ user: null, loaded: true });
        }
        return;
      }

      const check = validateSessionUser(parsed);
      if (!check.valid) {
        clearStoredSession();
        set({
          user: null,
          loaded: true,
          revocationNotice: check.revoked ? ACCOUNT_REVOKED_MESSAGE : null,
        });
        return;
      }

      if (
        !current ||
        current.id !== check.user?.id ||
        current.role !== check.user?.role ||
        current.roleId !== check.user?.roleId
      ) {
        set({ user: check.user, loaded: true });
      }
    } catch (e) {
      console.error("Error revalidating auth state:", e);
    }
  },

  login: async (username: string, password: string, rememberMe = true) => {
    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername || !cleanPassword) {
      return {
        success: false,
        message: "Please enter both username and password.",
      };
    }

    // 1. Check Super Admin credentials first (code-level prototype config)
    const superAdminCheck = verifySuperAdminCredentials(
      cleanUsername,
      cleanPassword
    );

    if (superAdminCheck.matchedIdentifier) {
      if (!superAdminCheck.authenticated) {
        return {
          success: false,
          message:
            "Invalid Super Admin credentials. Please check your password.",
        };
      }

      const superAdminUser: AuthUser = {
        id: superAdminConfig.id,
        username: superAdminConfig.username,
        name: superAdminConfig.name,
        role: superAdminConfig.role,
        accountType: "super_admin",
        loginAt: new Date().toISOString(),
        rememberMe,
      };

      persistSessionUser(superAdminUser, rememberMe);
      set({ user: superAdminUser, loaded: true });

      return {
        success: true,
        message: "Welcome, Super Admin!",
        user: superAdminUser,
        redirectTo: "/super-admin",
      };
    }

    // 2. Check registered installation staff users in Local Storage
    const staffUser = findStoredStaffUserByUsername(cleanUsername);
    if (staffUser) {
      if (staffUser.status !== "Active") {
        return {
          success: false,
          message: ACCOUNT_REVOKED_MESSAGE,
        };
      }

      const passwordMatches = await verifyStaffPassword(
        cleanPassword,
        staffUser.passwordCredential
      );

      if (!passwordMatches) {
        return {
          success: false,
          message: "Invalid username or password.",
        };
      }

      const updatedStaff = touchStaffUserLastLogin(staffUser.id) ?? staffUser;
      const revocations = readSessionRevocations();
      const prevRevokedMs = revocations.byUserId[updatedStaff.id]
        ? Date.parse(revocations.byUserId[updatedStaff.id])
        : 0;
      const issuedLoginAt = new Date(
        Math.max(Date.now(), Number.isNaN(prevRevokedMs) ? 0 : prevRevokedMs + 1)
      ).toISOString();

      const authenticatedStaff: AuthUser = {
        id: updatedStaff.id,
        username: updatedStaff.username,
        name: updatedStaff.fullName,
        role: resolveRoleName(updatedStaff.roleId, updatedStaff.role),
        roleId: updatedStaff.roleId,
        accountType: "restaurant_user",
        loginAt: issuedLoginAt,
        rememberMe,
      };

      persistSessionUser(authenticatedStaff, rememberMe);
      set({ user: authenticatedStaff, loaded: true, revocationNotice: null });

      return {
        success: true,
        message: `Welcome, ${authenticatedStaff.name}!`,
        user: authenticatedStaff,
        redirectTo: "/",
      };
    }

    // 3. Block deleted accounts from falling back to prototype demo login
    if (isUsernameDeleted(cleanUsername)) {
      return {
        success: false,
        message: ACCOUNT_REVOKED_MESSAGE,
      };
    }

    // 4. Fallback: preserve existing prototype login for unregistered demo accounts
    const isLegacyAdmin = cleanUsername.toLowerCase() === "admin";
    const authenticatedUser: AuthUser = {
      id: `user-${cleanUsername.toLowerCase()}`,
      username: cleanUsername,
      name: cleanUsername,
      role: isLegacyAdmin ? "Admin" : "User",
      roleId: isLegacyAdmin ? "role-restaurant-owner" : "role-cashier",
      accountType: "restaurant_user",
      loginAt: new Date().toISOString(),
      rememberMe,
    };

    persistSessionUser(authenticatedUser, rememberMe);
    set({ user: authenticatedUser, loaded: true, revocationNotice: null });

    return {
      success: true,
      message: `Welcome, ${authenticatedUser.username}!`,
      user: authenticatedUser,
      redirectTo: "/",
    };
  },

  logout: () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem(AUTH_STORAGE_KEY);
        sessionStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (e) {
      console.error("Error clearing auth user:", e);
    }
    set({ user: null });
  },
}));
