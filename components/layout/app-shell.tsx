"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  PanelLeft,
  Menu,
  LogIn,
  LogOut,
} from "lucide-react";
import { toast } from "sonner";

import { AppSidebar } from "@/components/layout/app-sidebar";
import { AppHeader } from "@/components/layout/app-header";
import { DisplayControls } from "@/components/layout/display-controls";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuthStore } from "@/stores/auth.store";

type AppShellProps = {
  children: ReactNode;
};

const pageDetails: Record<
  string,
  { title: string; description: string }
> = {
  "/overview": {
    title: "Overview Data",
    description: "Analytics Dashboard",
  },
  "/": {
    title: "Billing Counter",
    description: "Create customer bills and process payments.",
  },
  "/menu": {
    title: "Menu Management",
    description: "Add, edit, and manage food items and prices.",
  },
  "/inventory": {
    title: "Inventory Management",
    description: "Manually track raw materials and monitor stock levels.",
  },
  "/notifications": {
    title: "Stock Notifications",
    description: "Real-time stock alerts and replenishment warnings.",
  },
  "/history": {
    title: "Bill History",
    description: "View your previous customer bills.",
  },
  "/settings": {
    title: "Settings",
    description: "Manage your billing application settings.",
  },
};

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const user = useAuthStore((state) => state.user);
  const loaded = useAuthStore((state) => state.loaded);
  const loadUser = useAuthStore((state) => state.loadUser);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (!loaded) {
      loadUser();
    }
  }, [loaded, loadUser]);

  const handleLogout = () => {
    logout();
    toast.info("Logged out from billing counter");
    router.push("/login");
  };

  // If on login page, render full screen without dashboard chrome
  if (pathname === "/login") {
    return (
      <div className="min-h-screen w-full overflow-y-auto bg-white dark:bg-zinc-950">
        {children}
      </div>
    );
  }

  const currentPage =
    pageDetails[pathname] ??
    (pathname.startsWith("/menu/")
      ? pageDetails["/menu"]
      : {
          title: "EveryKadai",
          description: "Every Shop. One Smart Platform.",
        });

  return (
    <div
      className="flex w-full overflow-hidden bg-slate-50 dark:bg-zinc-950 text-slate-900 dark:text-zinc-100"
      style={{
        height: "calc(100dvh / var(--zoom-factor, 1))",
        minHeight: "calc(100dvh / var(--zoom-factor, 1))",
      }}
    >
      {/* Desktop Sidebar */}
      <div
        className={`hidden h-full shrink-0 overflow-hidden transition-[width] duration-300 md:block ${
          sidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        <AppSidebar collapsed={sidebarCollapsed} />
      </div>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Desktop Topbar */}
        <header className="hidden h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-5 md:flex dark:border-zinc-800 dark:bg-zinc-900">
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={
                sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"
              }
              onClick={() => setSidebarCollapsed((current) => !current)}
              className="text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
            >
              <PanelLeft size={20} />
            </Button>

            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-slate-900 dark:text-white">
                Hello {user ? (user.username || user.name) : "User"}
              </span>
              {user?.role && (
                <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold text-[#FF7A00] dark:bg-orange-950/60 dark:text-orange-400">
                  {user.role}
                </span>
              )}
            </div>
          </div>

          {/* Right Topbar Actions */}
          <div className="flex items-center gap-3">
            {/* Fullscreen, Zoom and Theme Controls */}
            <DisplayControls />

            {/* Auth Actions */}
            {user ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleLogout}
                className="h-8 border-slate-200 text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700 gap-1.5 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-red-950/40 dark:hover:border-red-900 dark:hover:text-red-400"
                title="Sign out of billing terminal"
              >
                <LogOut size={13} className="text-red-500" />
                Sign Out
              </Button>
            ) : (
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-8 border-orange-200 bg-orange-50 text-xs font-semibold text-[#FF7A00] hover:bg-orange-100 gap-1.5 dark:border-zinc-800 dark:bg-zinc-800 dark:text-orange-400"
              >
                <Link href="/login">
                  <LogIn size={13} />
                  Staff Login
                </Link>
              </Button>
            )}
          </div>
        </header>

        {/* Mobile Topbar and Drawer */}
        <Sheet
          open={mobileSidebarOpen}
          onOpenChange={setMobileSidebarOpen}
        >
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200/80 bg-white px-3 md:hidden dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center gap-2 min-w-0">
              <SheetTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Open sidebar"
                  className="text-slate-700 dark:text-zinc-300"
                >
                  <Menu size={21} />
                </Button>
              </SheetTrigger>

              <div className="flex items-center gap-2 min-w-0">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white keep-white p-1 border border-slate-200 shadow-xs dark:border-zinc-700">
                  <img
                    src="/images/WhatsApp%20Image%202026-10-28%20at%202.21.10%20PM.jpeg"
                    alt="EveryKadai Brand Logo"
                    className="h-full w-full object-contain"
                  />
                </div>

                <div className="flex items-center gap-1 font-black text-sm tracking-tight select-none">
                  <span className="text-[#0B1B3D] dark:text-white">EVERY</span>
                  <span className="text-[#E6004C]">KADAI</span>
                </div>
              </div>
            </div>

            {/* Mobile Actions */}
            <div className="flex items-center gap-2">
              <DisplayControls />
              {user ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={handleLogout}
                  className="size-8 text-red-500 hover:bg-red-50"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </Button>
              ) : (
                <Button
                  asChild
                  variant="ghost"
                  size="icon"
                  className="size-8 text-[#FF7A00] hover:bg-orange-50"
                  title="Staff Login"
                >
                  <Link href="/login">
                    <LogIn size={16} />
                  </Link>
                </Button>
              )}
            </div>
          </header>

          <SheetContent
            side="left"
            className="w-64 border-none bg-[#1E130B] p-0 text-white"
          >
        <SheetTitle className="sr-only">
          EveryKadai Navigation
        </SheetTitle>

        <AppSidebar
          onNavigate={() => setMobileSidebarOpen(false)}
        />
      </SheetContent>
    </Sheet>

    {/* Every page uses the same header and workspace */}
    <main className="flex min-h-0 flex-1 flex-col overflow-y-auto p-3 sm:p-4 lg:p-5">
      <AppHeader
        title={currentPage.title}
        description={currentPage.description}
      />

      <section className="mt-4 flex min-h-0 flex-1 flex-col">
        {children}
      </section>
    </main>
  </div>
</div>


);
}
