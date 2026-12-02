"use client";

import Link from "next/link";
import { Menu, PanelLeft, LogIn, LogOut, Clock3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SheetTrigger } from "@/components/ui/sheet";
import { DisplayControls } from "@/components/layout/display-controls";
import { HeaderNotificationBell } from "@/components/notifications/header-notification-bell";
import { BRAND_LOGO_SRC } from "@/components/brand/everykadai-logo";
import type { AuthUser } from "@/stores/auth.store";

type AppHeaderProps = {
  user: AuthUser | null;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onLogout: () => void;
};

export function AppHeader({
  user,
  sidebarCollapsed,
  onToggleSidebar,
  onLogout,
}: AppHeaderProps) {
  const displayName = user ? user.username || user.name || "User" : "Staff";

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-slate-200/90 bg-white px-3.5 shadow-2xs dark:border-[#343A40] dark:bg-[#1E2226] sm:px-5">
      {/* Left: Sidebar Toggle, Mobile Brand, User Greeting & Counter Status */}
      <div className="flex items-center gap-2.5 min-w-0">
        {/* Mobile Sidebar Drawer Trigger */}
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Open navigation menu"
            className="md:hidden h-8 w-8 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#252A30]"
          >
            <Menu size={19} />
          </Button>
        </SheetTrigger>

        {/* Desktop Sidebar Collapse Toggle */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleSidebar}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden md:inline-flex h-8 w-8 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#252A30] dark:hover:text-white"
        >
          <PanelLeft size={18} />
        </Button>

        {/* Mobile Brand Lockup */}
        <div className="flex items-center gap-2 min-w-0 md:hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white keep-white p-0.5 dark:border-[#343A40]">
            <img
              src={BRAND_LOGO_SRC}
              alt="EveryKadai"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="hidden min-[430px]:inline truncate text-sm font-black tracking-tight text-slate-900 dark:text-white">
            EVERY<span className="text-[#991B1B] dark:text-red-400">KADAI</span>
          </span>
        </div>

        {/* Desktop Divider + User Greeting & Role Badge */}
        <div className="hidden md:flex items-center gap-2.5 min-w-0">
          <span className="h-4 w-px bg-slate-200 dark:bg-[#343A40]" />
          <div className="flex items-center gap-2 min-w-0">
            <span className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
              Hello, {displayName}
            </span>
            {user?.role && (
              <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                {user.role}
              </span>
            )}
          </div>

          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <Clock3 size={12} className="text-[#991B1B] dark:text-red-400" />
            <span>Counter 01 · Active</span>
          </span>
        </div>
      </div>

      {/* Right: Display Controls + Notifications + Auth Button */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <DisplayControls />

        <HeaderNotificationBell />

        <span className="hidden sm:inline-block h-4 w-px bg-slate-200 dark:bg-[#343A40] mx-0.5" />

        {user ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onLogout}
              title="Sign out of billing terminal"
              className="hidden sm:inline-flex h-8 gap-1.5 border-slate-200 text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-[#991B1B] dark:border-[#343A40] dark:text-slate-200 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-300"
            >
              <LogOut size={13} className="text-[#991B1B] dark:text-red-400" />
              <span>Sign Out</span>
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onLogout}
              title="Sign Out"
              aria-label="Sign Out"
              className="sm:hidden h-8 w-8 text-[#991B1B] hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
            >
              <LogOut size={16} />
            </Button>
          </>
        ) : (
          <>
            <Button
              asChild
              variant="default"
              size="sm"
              className="hidden sm:inline-flex h-8 gap-1.5 text-xs font-semibold"
            >
              <Link href="/login">
                <LogIn size={13} />
                <span>Staff Login</span>
              </Link>
            </Button>

            <Button
              asChild
              variant="ghost"
              size="icon"
              title="Staff Login"
              aria-label="Staff Login"
              className="sm:hidden h-8 w-8 text-[#991B1B] hover:bg-red-50 dark:text-red-400"
            >
              <Link href="/login">
                <LogIn size={16} />
              </Link>
            </Button>
          </>
        )}
      </div>
    </header>
  );
}
