"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { AppFooter } from "@/components/layout/app-footer";
import { AccessDenied } from "@/components/auth/access-denied";
import { SuperAdminSidebar } from "@/components/super-admin/super-admin-sidebar";
import { SuperAdminHeader } from "@/components/super-admin/super-admin-header";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import {
  canAccessRoute,
  isRouteDisabledBySuperAdmin,
} from "@/features/permissions/permission-utils";
import { SESSION_REVOCATIONS_STORAGE_KEY } from "@/features/auth/session-revocation";
import { STAFF_USERS_STORAGE_KEY } from "@/features/users/user-storage";
import { useAuthStore } from "@/stores/auth.store";
import { useFeatureControlsStore } from "@/stores/feature-controls.store";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { useUserManagementStore } from "@/stores/user-management.store";
import { restoreBodyInteractiveState } from "@/lib/overlay-cleanup";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

type AppShellProps = {
  children: ReactNode;
};

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarPath, setMobileSidebarPath] = useState<string | null>(
    null
  );
  const mobileSidebarOpen = mobileSidebarPath === pathname;

  const user = useAuthStore((state) => state.user);
  const loaded = useAuthStore((state) => state.loaded);
  const revocationNotice = useAuthStore((state) => state.revocationNotice);
  const loadUser = useAuthStore((state) => state.loadUser);
  const revalidateSession = useAuthStore((state) => state.revalidateSession);
  const logout = useAuthStore((state) => state.logout);

  const roles = useRoleManagementStore((state) => state.roles);
  const rolesLoaded = useRoleManagementStore((state) => state.loaded);
  const loadRoles = useRoleManagementStore((state) => state.loadRoles);

  const featureConfig = useFeatureControlsStore((state) => state.config);
  const featuresLoaded = useFeatureControlsStore((state) => state.loaded);
  const loadFeatures = useFeatureControlsStore((state) => state.loadFeatures);

  const isSuperAdminRoute =
    pathname === "/super-admin" || pathname.startsWith("/super-admin/");

  useEffect(() => {
    if (!loaded) {
      loadUser();
    }
    if (!rolesLoaded) {
      loadRoles();
    }
    if (!featuresLoaded) {
      loadFeatures();
    }
  }, [loaded, loadUser, rolesLoaded, loadRoles, featuresLoaded, loadFeatures]);

  // Cross-tab Local Storage synchronization & focus revalidation
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleStorage = (event: StorageEvent) => {
      if (
        event.key === null ||
        event.key === STAFF_USERS_STORAGE_KEY ||
        event.key === SESSION_REVOCATIONS_STORAGE_KEY ||
        event.key === "hotel-billing-auth-user"
      ) {
        revalidateSession();
        if (event.key === STAFF_USERS_STORAGE_KEY) {
          useUserManagementStore.getState().loadUsers();
        }
      }
    };

    const handleFocus = () => {
      if (useAuthStore.getState().loaded) {
        revalidateSession();
      }
    };

    window.addEventListener("storage", handleStorage);
    window.addEventListener("focus", handleFocus);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
    };
  }, [revalidateSession]);

  // Revalidate session on route changes and redirect invalidated/unauthenticated sessions to /login
  useEffect(() => {
    if (!loaded) return;
    revalidateSession();
  }, [loaded, pathname, revalidateSession]);

  useEffect(() => {
    if (!loaded || pathname === "/login") return;
    if (!user) {
      if (revocationNotice) {
        toast.error(revocationNotice);
      }
      router.replace("/login");
    }
  }, [loaded, pathname, user, revocationNotice, router]);

  // Protect Super Admin route from non-Super Admin users
  useEffect(() => {
    if (!isSuperAdminRoute || !loaded || !user) return;
    if (user.accountType !== "super_admin") {
      toast.error("Access denied: Super Admin privileges required.");
      router.replace("/overview");
    }
  }, [isSuperAdminRoute, loaded, user, router]);

  // Clear any orphaned modal overlays / scroll-locks across route transitions
  useEffect(() => {
    const raf = requestAnimationFrame(() => restoreBodyInteractiveState());
    return () => cancelAnimationFrame(raf);
  }, [pathname]);

  const handleLogout = () => {
    logout();
    toast.info("Signed out from billing counter");
    router.push("/login");
  };

  // Render clean full-screen auth layout on /login
  if (pathname === "/login") {
    return (
      <div className="min-h-screen w-full overflow-y-auto bg-[var(--surface-page)]">
        {children}
      </div>
    );
  }

  // Render dedicated Super Admin workspace shell (separate from Restaurant POS)
  if (isSuperAdminRoute) {
    if (!loaded || !user || user.accountType !== "super_admin") {
      return (
        <div className="flex min-h-dvh w-full items-center justify-center bg-[var(--surface-page)] text-[var(--text-primary)]">
          <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Loader2 className="h-4 w-4 animate-spin text-[#A11D20]" />
            <span>Verifying Super Admin session...</span>
          </div>
        </div>
      );
    }

    const handleSuperAdminLogout = () => {
      logout();
      toast.info("Signed out from Super Admin session");
      router.push("/login");
    };

    return (
      <div
        id="super-admin-shell-root"
        className="flex h-dvh min-h-dvh w-full overflow-hidden bg-[var(--sa-surface-page)] text-[var(--sa-text-primary)]"
      >
        {/* Fixed Desktop Crimson Super Admin Sidebar */}
        <div
          className={cn(
            "hidden h-full shrink-0 overflow-hidden transition-[width] duration-200 md:block",
            sidebarCollapsed ? "w-[74px]" : "w-64"
          )}
        >
          <SuperAdminSidebar
            user={user}
            collapsed={sidebarCollapsed}
            onLogout={handleSuperAdminLogout}
          />
        </div>

        {/* Main Super Admin Workspace Container */}
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <Sheet
            open={mobileSidebarOpen}
            onOpenChange={(nextOpen) =>
              setMobileSidebarPath(nextOpen ? pathname : null)
            }
          >
            <SuperAdminHeader
              user={user}
              sidebarCollapsed={sidebarCollapsed}
              onToggleSidebar={() => setSidebarCollapsed((curr) => !curr)}
              onLogout={handleSuperAdminLogout}
            />

            <SheetContent
              side="left"
              className="w-64 border-none bg-[var(--sa-crimson-deep)] p-0 text-white"
            >
              <SheetTitle className="sr-only">
                EveryKadai Super Admin Navigation
              </SheetTitle>

              <SuperAdminSidebar
                user={user}
                onNavigate={() => setMobileSidebarPath(null)}
                onLogout={handleSuperAdminLogout}
              />
            </SheetContent>
          </Sheet>

          <main className="erp-scroll flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto">
            <div className="flex flex-1 flex-col p-4 sm:p-6 lg:p-7">
              {children}
            </div>
            <AppFooter />
          </main>
        </div>
      </div>
    );
  }

  const isPosTerminal = pathname === "/pos" || pathname === "/";
  const allAuthLoaded = loaded && rolesLoaded && featuresLoaded;
  const isRouteAllowed = allAuthLoaded
    ? canAccessRoute(user, pathname, roles, featureConfig)
    : true;
  const disabledBySuperAdmin =
    allAuthLoaded &&
    user?.accountType !== "super_admin" &&
    isRouteDisabledBySuperAdmin(pathname, featureConfig);

  if (loaded && !user) {
    return (
      <div className="flex min-h-dvh w-full items-center justify-center bg-[var(--surface-page)] text-[var(--text-primary)]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">
          <Loader2 className="h-4 w-4 animate-spin text-[#A11D20]" />
          <span>Redirecting to sign in...</span>
        </div>
      </div>
    );
  }

  return (
    <div
      id="app-shell-root"
      className="flex w-full overflow-hidden bg-[var(--surface-page)] text-[var(--text-primary)]"
      style={{
        height: "calc(100dvh / var(--zoom-factor, 1))",
        minHeight: "calc(100dvh / var(--zoom-factor, 1))",
      }}
    >
      {/* Fixed Desktop Crimson Sidebar */}
      <div
        className={cn(
          "hidden h-full shrink-0 overflow-hidden transition-[width] duration-200 md:block",
          sidebarCollapsed ? "w-[74px]" : "w-64"
        )}
      >
        <AppSidebar collapsed={sidebarCollapsed} />
      </div>

      {/* Main Workspace Container */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Sheet
          open={mobileSidebarOpen}
          onOpenChange={(nextOpen) =>
            setMobileSidebarPath(nextOpen ? pathname : null)
          }
        >
          <AppHeader
            user={user}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((curr) => !curr)}
            onLogout={handleLogout}
          />

          <SheetContent
            side="left"
            className="w-64 border-none bg-[#7A1216] p-0 text-white"
          >
            <SheetTitle className="sr-only">
              EveryKadai Navigation
            </SheetTitle>

            <AppSidebar onNavigate={() => setMobileSidebarPath(null)} />
          </SheetContent>
        </Sheet>

        {/* Independently Scrolling Workspace + Fixed POS Terminal Shell */}
        <main
          className={cn(
            "erp-scroll flex min-h-0 flex-1 flex-col overflow-x-hidden",
            isPosTerminal ? "overflow-y-auto lg:overflow-hidden" : "overflow-y-auto"
          )}
        >
          <div
            className={cn(
              "flex flex-1 flex-col p-3.5 sm:p-5",
              isPosTerminal
                ? "lg:min-h-0 lg:overflow-hidden lg:px-5 lg:py-4"
                : "lg:p-6"
            )}
          >
            {!allAuthLoaded ? (
              <div className="flex flex-1 items-center justify-center py-16">
                <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-[#A11D20]" />
                  <span>Checking permissions...</span>
                </div>
              </div>
            ) : isRouteAllowed ? (
              children
            ) : (
              <AccessDenied
                user={user}
                roles={roles}
                featureConfig={featureConfig}
                disabledBySuperAdmin={disabledBySuperAdmin}
                pathname={pathname}
                onLogout={handleLogout}
              />
            )}
          </div>
          <AppFooter />
        </main>
      </div>
    </div>
  );
}
