"use client";

import { usePathname } from "next/navigation";
import {
  ChevronRight,
  LogOut,
  Menu,
  PanelLeft,
  ShieldCheck,
} from "lucide-react";

import { BRAND_LOGO_SRC } from "@/components/brand/everykadai-logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { SheetTrigger } from "@/components/ui/sheet";
import { SUPER_ADMIN_NAV_ITEMS } from "@/features/super-admin/super-admin.mock";
import type { AuthUser } from "@/stores/auth.store";

type SuperAdminHeaderProps = {
  user: AuthUser | null;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
  onLogout: () => void;
};

export function SuperAdminHeader({
  user,
  sidebarCollapsed,
  onToggleSidebar,
  onLogout,
}: SuperAdminHeaderProps) {
  const pathname = usePathname();
  const activeNav =
    SUPER_ADMIN_NAV_ITEMS.find((item) =>
      item.href === "/super-admin"
        ? pathname === "/super-admin"
        : pathname === item.href || pathname.startsWith(`${item.href}/`)
    ) ?? SUPER_ADMIN_NAV_ITEMS[0];

  return (
    <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[var(--sa-border)] bg-[var(--sa-surface-card)] px-4 shadow-2xs transition-colors duration-150 motion-reduce:transition-none sm:px-6">
      {/* Left: Drawer Trigger, Collapse Toggle, Brand/Breadcrumb & Badge */}
      <div className="flex min-w-0 items-center gap-2.5">
        <SheetTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Open super admin navigation menu"
            className="h-8 w-8 text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-[#252A30] md:hidden"
          >
            <Menu size={19} />
          </Button>
        </SheetTrigger>

        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          onClick={onToggleSidebar}
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden h-8 w-8 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#252A30] dark:hover:text-white md:inline-flex"
        >
          <PanelLeft size={18} />
        </Button>

        {/* Mobile Brand Lockup */}
        <div className="flex min-w-0 items-center gap-2 md:hidden">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-white keep-white p-0.5 dark:border-[#343A40]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={BRAND_LOGO_SRC}
              alt="EveryKadai"
              className="h-full w-full object-contain"
            />
          </div>
          <span className="hidden truncate text-sm font-bold tracking-tight text-[var(--sa-text-primary)] min-[430px]:inline">
            EVERY<span className="text-[#A11D20] dark:text-red-400">KADAI</span>
          </span>
        </div>

        {/* Desktop Breadcrumb & Super Admin Badge */}
        <div className="hidden min-w-0 items-center gap-2.5 md:flex">
          <span className="h-4 w-px bg-[var(--sa-border)]" />
          <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
            <span className="font-medium text-[var(--sa-text-secondary)]">
              Installation
            </span>
            <ChevronRight
              size={14}
              className="shrink-0 text-slate-400 dark:text-slate-500"
            />
            <span className="truncate font-semibold text-[var(--sa-text-primary)]">
              {activeNav.label}
            </span>
          </div>

          <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wide text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
            <ShieldCheck size={12} />
            <span>Super Admin</span>
          </span>
        </div>
      </div>

      {/* Right: Theme Controls, Account Summary & Sign Out */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
        <ThemeToggle className="border-slate-200 bg-white dark:border-[#343A40] dark:bg-[#141619]" />

        <span className="mx-0.5 hidden h-4 w-px bg-slate-200 dark:bg-[#343A40] sm:inline-block" />

        <div className="hidden items-center gap-2 rounded-lg border border-slate-200/80 bg-slate-50/70 px-2.5 py-1 lg:flex dark:border-[#343A40] dark:bg-[#141619]">
          <span className="flex h-5 w-5 items-center justify-center rounded-md bg-[#991B1B] text-[10px] font-extrabold text-white">
            {(user?.username || "S").charAt(0).toUpperCase()}
          </span>
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
            {user?.username || "superadmin"}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onLogout}
          title="Sign out from Super Admin session"
          className="hidden h-8 gap-1.5 border-slate-200 text-xs font-semibold text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-[#991B1B] dark:border-[#343A40] dark:text-slate-200 dark:hover:border-red-900/60 dark:hover:bg-red-950/40 dark:hover:text-red-300 sm:inline-flex"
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
          className="h-8 w-8 text-[#991B1B] hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 sm:hidden"
        >
          <LogOut size={16} />
        </Button>
      </div>
    </header>
  );
}
