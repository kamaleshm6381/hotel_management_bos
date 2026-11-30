"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo } from "react";
import {
  ReceiptText,
  Utensils,
  History,
  Settings,
  ChartColumnIncreasing,
  ChevronRight,
  Boxes,
  Bell,
  LogIn,
  LogOut,
} from "lucide-react";
import { useNotificationStore } from "@/stores/notification.store";
import { useAuthStore } from "@/stores/auth.store";

const navigationItems = [
  {
    label: "Billing Overview",
    icon: ChartColumnIncreasing,
    href: "/overview",
    description: "Sales and analytics",
  },
  {
    label: "Billing Counter",
    icon: ReceiptText,
    href: "/",
    description: "Create customer bills",
  },
  {
    label: "Menu Management",
    icon: Utensils,
    href: "/menu",
    description: "Manage food items",
  },
  {
    label: "Inventory",
    icon: Boxes,
    href: "/inventory",
    description: "Raw material stock",
  },
  {
    label: "Notifications",
    icon: Bell,
    href: "/notifications",
    description: "Stock alerts & updates",
    badge: true,
  },
  {
    label: "Bill History",
    icon: History,
    href: "/history",
    description: "View previous bills",
  },
  {
    label: "Settings",
    icon: Settings,
    href: "/settings",
    description: "Application settings",
  },
];

type AppSidebarProps = {
  collapsed?: boolean;
  onNavigate?: () => void;
};

export function AppSidebar({
  collapsed = false,
  onNavigate,
}: AppSidebarProps) {
  const pathname = usePathname();
  const notifications = useNotificationStore((state) => state.notifications);
  const loaded = useNotificationStore((state) => state.loaded);
  const loadNotifications = useNotificationStore(
    (state) => state.loadNotifications
  );

  const user = useAuthStore((state) => state.user);
  const authLoaded = useAuthStore((state) => state.loaded);
  const loadUser = useAuthStore((state) => state.loadUser);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    if (!loaded) {
      loadNotifications();
    }
    if (!authLoaded) {
      loadUser();
    }
  }, [loaded, loadNotifications, authLoaded, loadUser]);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  return (
    <aside
      className={`flex h-full min-h-0 shrink-0 flex-col overflow-hidden
        border-r border-zinc-800/80 bg-zinc-950 text-white
        transition-[width] duration-300
        ${collapsed ? "w-20 p-3" : "w-64 p-4"}`}
    >
      <div
        className={`mb-6 flex shrink-0 items-center ${collapsed ? "justify-center" : "gap-3"}`}
      >
        <div
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white keep-white shadow-md ring-1 ring-white/20 transition-transform duration-200 hover:scale-105 ${
            collapsed ? "h-11 w-11 p-1 rounded-xl" : "h-14 w-14 p-1.5 rounded-2xl"
          }`}
        >
          <img
            src="/images/WhatsApp%20Image%202026-10-28%20at%202.21.10%20PM.jpeg"
            alt="EveryKadai Brand Logo"
            className="h-full w-full object-contain"
          />
        </div>

        {!collapsed && (
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1.5 text-lg font-black tracking-tight leading-none select-none">
              <span className="text-white">EVERY</span>
              <span className="text-[#E6004C]">KADAI</span>
            </h1>
            <p className="mt-1.5 truncate text-[11px] font-medium tracking-normal text-zinc-400">
              Every Shop. One Smart Platform.
            </p>
          </div>
        )}
      </div>

      {!collapsed && (
        <p className="mb-2 shrink-0 px-3 text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-500">
          Main Menu
        </p>
      )}

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
              pathname.startsWith(`${item.href}/`);
          const showBadge = item.badge && unreadCount > 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : item.description}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              onClick={onNavigate}
              className={`group relative flex min-h-10 w-full items-center rounded-lg py-2.5 transition-all duration-150 ${
                collapsed
                  ? "justify-center px-2"
                  : "justify-start gap-3 px-3"
              } ${
                isActive
                  ? "bg-gradient-to-r from-[#FF7A00] to-[#EA580C] text-white shadow-md shadow-orange-500/20 font-semibold"
                  : "text-zinc-400 hover:bg-zinc-900 hover:text-white"
              }`}
            >
              {isActive && (
                <span className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-white/90" />
              )}

              <div className="relative shrink-0">
                <Icon
                  size={18}
                  strokeWidth={isActive ? 2.2 : 1.8}
                />
                {collapsed && showBadge && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-zinc-950" />
                )}
              </div>

              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1 truncate text-left text-xs font-semibold">
                    {item.label}
                  </span>
                  {showBadge && (
                    <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-xs">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                  {isActive && !showBadge && (
                    <ChevronRight
                      size={15}
                      className="shrink-0 text-white/80"
                    />
                  )}
                </>
              )}
            </Link>
          );
        })}
      </nav>

      <div className="mt-3 shrink-0 border-t border-zinc-800/80 pt-3">
        {!collapsed ? (
          user ? (
            <div className="rounded-xl bg-zinc-900/90 border border-zinc-800/80 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-r from-[#FF7A00] to-[#EA580C] text-xs font-bold text-white shadow-xs">
                    {(user.username || user.name || "U").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {user.username || user.name || "User"}
                    </p>
                    <p className="truncate text-[10px] font-medium text-zinc-400">
                      {user.role || "Operator"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => logout()}
                  title="Sign Out"
                  className="text-zinc-400 hover:text-red-400 p-1 shrink-0 transition-colors"
                >
                  <LogOut size={14} />
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={onNavigate}
              className="flex items-center justify-between rounded-xl bg-zinc-900 border border-zinc-800 p-2.5 text-xs font-semibold text-zinc-300 hover:bg-zinc-850 hover:text-white transition-colors"
            >
              <span className="flex items-center gap-2">
                <LogIn size={15} className="text-[#FF7A00]" />
                <span>Staff Login</span>
              </span>
              <ChevronRight size={14} className="text-zinc-500" />
            </Link>
          )
        ) : (
          <div
            title={user ? (user.username || user.name || "User") : "Staff Login"}
            className="flex justify-center"
          >
            {user ? (
              <button
                type="button"
                onClick={() => logout()}
                title={`Logged in as ${user.username || user.name}. Click to logout.`}
                className="flex size-7 items-center justify-center rounded-lg bg-gradient-to-r from-[#FF7A00] to-[#EA580C] text-xs font-bold text-white hover:opacity-90 transition-opacity"
              >
                {(user.username || user.name || "U").charAt(0).toUpperCase()}
              </button>
            ) : (
              <Link href="/login" onClick={onNavigate} className="text-[#FF7A00] hover:text-white">
                <LogIn size={18} />
              </Link>
            )}
          </div>
        )}
      </div>
    </aside>

  );
}
