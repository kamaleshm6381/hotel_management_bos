import { create } from "zustand";

export interface AuthUser {
  id: string;
  username: string;
  name?: string;
  role?: string;
  counter?: string;
}

const AUTH_STORAGE_KEY = "hotel-billing-auth-user";

interface AuthState {
  user: AuthUser | null;
  loaded: boolean;
  loadUser: () => void;
  login: (
    username: string,
    password: string
  ) => { success: boolean; message: string; user?: AuthUser };
  logout: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  loaded: false,

  loadUser: () => {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        set({ user: parsed, loaded: true });
        return;
      }
    } catch (e) {
      console.error("Error reading auth state:", e);
    }
    set({ loaded: true });
  },

  login: (username: string, password: string) => {
    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername || !cleanPassword) {
      return {
        success: false,
        message: "Please enter both username and password.",
      };
    }

    const authenticatedUser: AuthUser = {
      id: `user-${cleanUsername.toLowerCase()}`,
      username: cleanUsername,
      name: cleanUsername,
      role: cleanUsername.toLowerCase() === "admin" ? "Admin" : "User",
    };

    try {
      if (typeof window !== "undefined") {
        localStorage.setItem(
          AUTH_STORAGE_KEY,
          JSON.stringify(authenticatedUser)
        );
      }
    } catch (e) {
      console.error("Error persisting auth user:", e);
    }

    set({ user: authenticatedUser });
    return {
      success: true,
      message: `Welcome, ${authenticatedUser.username}!`,
      user: authenticatedUser,
    };
  },

  logout: () => {
    try {
      if (typeof window !== "undefined") {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch (e) {
      console.error("Error clearing auth user:", e);
    }
    set({ user: null });
  },
}));
