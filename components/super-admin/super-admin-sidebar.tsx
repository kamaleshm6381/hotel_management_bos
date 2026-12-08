"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Gauge,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  SlidersHorizontal,
  Users,
} from "lucide-react";

import { BRAND_LOGO_SRC } from "@/components/brand/everykadai-logo";
import { SUPER_ADMIN_NAV_ITEMS } from "@/features/super-admin/super-admin.mock";
import { cn } from "@/lib/utils";
import type { AuthUser } from "@/stores/auth.store";

const NAV_ICON_MAP: Record<
  string,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  "/super-admin": LayoutDashboard,
  "/super-admin/users": Users,
  "/super-admin/roles": Shield,
  "/super-admin/features": SlidersHorizontal,
  "/super-admin/limits": Gauge,
  "/super-admin/settings": Settings,
};

type SuperAdminSidebarProps = {
  user: AuthUser | null;
  collapsed?: boolean;
  onNavigate?: () => void;
  onLogout: () => void;
};

export function SuperAdminSidebar({
  user,
  collapsed = false,
  onNavigate,
  onLogout,
}: SuperAdminSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "super-admin-sidebar-nav flex h-full min-h-0 shrink-0 flex-col overflow-hidden text-white select-none transition-[width] duration-200 motion-reduce:transition-none",
        collapsed ? "w-[74px]" : "w-64"
      )}
    >
      {/* Brand Lockup Header */}
      <div
        className={cn(
          "flex h-14 shrink-0 items-center border-b border-white/15 px-3.5",
          collapsed ? "justify-center" : "gap-2.5"
        )}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white keep-white p-1 shadow-xs ring-1 ring-white/25">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_LOGO_SRC}
            alt="EveryKadai Logo"
            className="h-full w-full object-contain"
          />
        </div>

        {!collapsed && (
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1 text-[14px] font-bold tracking-tight leading-none text-white">
              <span>EVERY</span>
              <span className="text-red-200">KADAI</span>
            </div>
            <p className="mt-1 truncate text-[11px] font-medium leading-none text-white/75">
              Installation Master Control
            </p>
          </div>
        )}
      </div>

      {/* Navigation Section Label */}
      {!collapsed && (
        <div className="shrink-0 px-4 pt-3.5 pb-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-white/60">
            Super Admin
          </p>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        className={cn(
          "sidebar-scroll min-h-0 flex-1 space-y-1 overflow-y-auto px-2.5 py-2",
          collapsed && "pt-4"
        )}
        aria-label="Super Admin Sidebar Navigation"
      >
        {SUPER_ADMIN_NAV_ITEMS.map((item) => {
          const Icon = NAV_ICON_MAP[item.href] ?? LayoutDashboard;
          const isActive =
            item.href === "/super-admin"
              ? pathname === "/super-admin"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.description}
              aria-current={isActive ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "group relative flex min-h-10 items-center rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none",
                collapsed
                  ? "justify-center px-2 py-2.5"
                  : "gap-2.5 px-3 py-2",
                isActive
                  ? "bg-white text-[#A11D20] shadow-xs"
                  : "text-white/85 hover:bg-white/[0.12] hover:text-white"
              )}
            >
              <Icon
                size={16}
                className={cn(
                  "shrink-0 transition-colors duration-150 motion-reduce:transition-none",
                  isActive ? "text-[#A11D20]" : "text-white/85 group-hover:text-white"
                )}
              />
              {!collapsed && (
                <span
                  className={cn(
                    "min-w-0 flex-1 truncate text-[13.5px] leading-snug",
                    isActive ? "font-semibold" : "font-medium"
                  )}
                >
                  {item.label}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Fixed Sidebar Footer */}
      <div className="sidebar-footer shrink-0 space-y-2.5 p-3">
        {!collapsed ? (
          <div className="rounded-xl border border-white/15 bg-black/15 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-semibold text-[#A11D20] shadow-xs">
                  {(user?.name || user?.username || "S")
                    .charAt(0)
                    .toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold leading-tight text-white">
                    {user?.name || user?.username || "Super Admin"}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] font-medium leading-tight text-white/75">
                    Installation Admin
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onLogout}
                title="Sign Out"
                aria-label="Sign Out"
                className="shrink-0 cursor-pointer rounded-lg p-1.5 text-white/70 transition-colors duration-150 hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none"
              >
                <LogOut size={14} />
              </button>
            </div>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onLogout}
              title="Signed in as Super Admin. Click to sign out."
              aria-label="Sign Out"
              className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-white text-xs font-extrabold text-[#A11D20] shadow-xs transition-colors duration-150 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none"
            >
              {(user?.name || user?.username || "S").charAt(0).toUpperCase()}
            </button>
          </div>
        )}

        {!collapsed && (
          <p className="text-center text-[10px] font-medium tracking-wide text-white/55">
            EveryKadai Installation Control
          </p>
        )}
      </div>
    </aside>
  );
}
