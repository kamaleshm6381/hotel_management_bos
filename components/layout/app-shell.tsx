"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { AppFooter } from "@/components/layout/app-footer";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useAuthStore } from "@/stores/auth.store";
import { restoreBodyInteractiveState } from "@/lib/overlay-cleanup";
import { cn } from "@/lib/utils";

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
  const loadUser = useAuthStore((state) => state.loadUser);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (!loaded) {
      loadUser();
    }
  }, [loaded, loadUser]);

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

  const isPosTerminal = pathname === "/";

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
            {children}
          </div>
          <AppFooter />
        </main>
      </div>
    </div>
  );
}
