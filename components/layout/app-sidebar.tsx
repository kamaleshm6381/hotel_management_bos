"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import {
  ReceiptText,
  Utensils,
  History,
  Settings,
  ChartColumnIncreasing,
  ChevronRight,
  ChevronDown,
  Boxes,
  Bell,
  LogIn,
  LogOut,
  BarChart3,
  LayoutDashboard,
  TrendingUp,
  UtensilsCrossed,
  CreditCard,
} from "lucide-react";
import { useNotificationStore } from "@/stores/notification.store";
import { useAuthStore } from "@/stores/auth.store";
import { BRAND_LOGO_SRC } from "@/components/brand/everykadai-logo";
import {
  REPORT_NAV_ITEMS,
  type ReportNavId,
} from "@/features/reports/report-nav";
import { cn } from "@/lib/utils";

const REPORT_ICON_MAP: Record<
  ReportNavId,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  dashboard: LayoutDashboard,
  sales: TrendingUp,
  items: UtensilsCrossed,
  payments: CreditCard,
};

const navigationItems = [
  {
    label: "Billing Overview",
    icon: ChartColumnIncreasing,
    href: "/overview",
    description: "Sales & performance analytics",
  },
  {
    label: "Billing Counter",
    icon: ReceiptText,
    href: "/",
    description: "Create bills & process payments",
  },
  {
    label: "Menu Management",
    icon: Utensils,
    href: "/menu",
    description: "Manage dishes, categories & pricing",
  },
  {
    label: "Inventory",
    icon: Boxes,
    href: "/inventory",
    description: "Raw materials & stock levels",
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
    description: "Invoices & settlement records",
  },
  {
    label: "Settings",
    icon: Settings,
    href: "/settings",
    description: "Display & system preferences",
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
  const [reportsOverride, setReportsOverride] = useState<{
    pathname: string;
    mode: "open" | "closed";
  } | null>(null);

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

  const isReportsRoute = REPORT_NAV_ITEMS.some(
    (item) => pathname === item.href
  );
  const reportsExpanded =
    reportsOverride && reportsOverride.pathname === pathname
      ? reportsOverride.mode === "open"
      : isReportsRoute;

  const toggleReportsDropdown = () => {
    setReportsOverride({
      pathname,
      mode: reportsExpanded ? "closed" : "open",
    });
  };

  return (
    <aside
      className={cn(
        "sidebar-nav flex h-full min-h-0 shrink-0 flex-col overflow-hidden text-white select-none transition-[width] duration-200 motion-reduce:transition-none",
        collapsed ? "w-[74px]" : "w-64"
      )}
    >
      {/* Brand Lockup Header */}
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-white/15 px-3.5",
          collapsed ? "justify-center" : "gap-3"
        )}
      >
        <div
          className={cn(
            "flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white keep-white shadow-sm ring-1 ring-white/25 transition-transform duration-200 hover:scale-105",
            collapsed ? "h-10 w-10 p-1" : "h-10 w-10 p-1"
          )}
        >
          <img
            src={BRAND_LOGO_SRC}
            alt="EveryKadai Logo"
            className="h-full w-full object-contain"
          />
        </div>

        {!collapsed && (
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1 text-[15px] font-black tracking-tight leading-none text-white">
              <span>EVERY</span>
              <span className="text-red-200">KADAI</span>
            </h1>
            <p className="mt-1 truncate text-[10.5px] font-medium text-white/75">
              Restaurant Billing & POS
            </p>
          </div>
        )}
      </div>

      {/* Main Navigation Label */}
      {!collapsed && (
        <div className="px-4 pt-4 pb-1.5 shrink-0">
          <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-white/60">
            Main Menu
          </p>
        </div>
      )}

      {/* Scrollable Navigation Links */}
      <nav
        className={cn(
          "sidebar-scroll min-h-0 flex-1 overflow-y-auto px-2.5 py-2 space-y-1",
          collapsed && "pt-4"
        )}
        aria-label="Primary Sidebar Navigation"
      >
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href ||
                pathname.startsWith(`${item.href}/`);
          const showBadge = item.badge && unreadCount > 0;

          const navLink = (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : item.description}
              aria-label={item.label}
              aria-current={isActive ? "page" : undefined}
              onClick={onNavigate}
              className={cn(
                "group relative flex min-h-10 w-full items-center rounded-lg py-2 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none",
                collapsed ? "justify-center px-2" : "justify-start gap-3 px-3",
                isActive
                  ? "bg-white font-semibold text-[#A11D20]"
                  : "font-medium text-white/85 hover:bg-white/[0.12] hover:text-white"
              )}
            >
              <div className="relative shrink-0">
                <Icon
                  size={17}
                  strokeWidth={isActive ? 2.2 : 1.85}
                  className={cn(
                    "transition-colors duration-150",
                    isActive
                      ? "text-[#A11D20]"
                      : "text-white/85 group-hover:text-white"
                  )}
                />
                {collapsed && showBadge && (
                  <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5 rounded-full bg-white ring-2 ring-[#7A1216]" />
                )}
              </div>

              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1 truncate text-left text-[13px]">
                    {item.label}
                  </span>

                  {showBadge && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none financial-value",
                        isActive
                          ? "bg-[#A11D20] text-white"
                          : "bg-white text-[#A11D20]"
                      )}
                    >
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}

                  {isActive && !showBadge && (
                    <ChevronRight
                      size={14}
                      className="shrink-0 text-[#A11D20]/70"
                    />
                  )}
                </>
              )}
            </Link>
          );

          if (item.href !== "/history") {
            return navLink;
          }

          return (
            <div key="history-and-reports" className="space-y-1">
              {navLink}

              {/* Collapsible Reports Dropdown */}
              {collapsed ? (
                <Link
                  href="/reports"
                  title="Reports & Analytics"
                  aria-label="Reports"
                  aria-current={isReportsRoute ? "page" : undefined}
                  onClick={onNavigate}
                  className={cn(
                    "group relative flex min-h-10 w-full items-center justify-center rounded-lg px-2 py-2 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none",
                    isReportsRoute
                      ? "bg-white font-semibold text-[#A11D20]"
                      : "font-medium text-white/85 hover:bg-white/[0.12] hover:text-white"
                  )}
                >
                  <BarChart3
                    size={17}
                    strokeWidth={isReportsRoute ? 2.2 : 1.85}
                    className={cn(
                      "transition-colors duration-150",
                      isReportsRoute
                        ? "text-[#A11D20]"
                        : "text-white/85 group-hover:text-white"
                    )}
                  />
                </Link>
              ) : (
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={toggleReportsDropdown}
                    aria-expanded={reportsExpanded}
                    aria-controls="sidebar-reports-submenu"
                    className={cn(
                      "group relative flex min-h-10 w-full cursor-pointer items-center justify-start gap-3 rounded-lg px-3 py-2 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none",
                      isReportsRoute
                        ? "bg-white/[0.16] font-semibold text-white"
                        : "font-medium text-white/85 hover:bg-white/[0.12] hover:text-white"
                    )}
                  >
                    <BarChart3
                      size={17}
                      strokeWidth={isReportsRoute ? 2.2 : 1.85}
                      className={cn(
                        "shrink-0 transition-colors duration-150",
                        isReportsRoute
                          ? "text-white"
                          : "text-white/85 group-hover:text-white"
                      )}
                    />
                    <span className="min-w-0 flex-1 truncate text-left text-[13px]">
                      Reports
                    </span>
                    <ChevronDown
                      size={14}
                      className={cn(
                        "shrink-0 text-white/80 transition-transform duration-200 motion-reduce:transition-none",
                        reportsExpanded ? "rotate-0" : "-rotate-90"
                      )}
                    />
                  </button>

                  {reportsExpanded && (
                    <div
                      id="sidebar-reports-submenu"
                      className="ml-4 space-y-0.5 border-l border-white/20 pl-2.5"
                    >
                      {REPORT_NAV_ITEMS.map((sub) => {
                        const SubIcon = REPORT_ICON_MAP[sub.id];
                        const subActive = pathname === sub.href;
                        return (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            title={sub.description}
                            aria-current={subActive ? "page" : undefined}
                            onClick={onNavigate}
                            className={cn(
                              "flex min-h-8.5 w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-[12px] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none",
                              subActive
                                ? "bg-white font-semibold text-[#A11D20]"
                                : "font-medium text-white/80 hover:bg-white/[0.12] hover:text-white"
                            )}
                          >
                            <SubIcon
                              size={14}
                              className={cn(
                                "shrink-0",
                                subActive ? "text-[#A11D20]" : "text-white/75"
                              )}
                            />
                            <span className="min-w-0 flex-1 truncate">
                              {sub.label}
                            </span>
                            {subActive && (
                              <span
                                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#A11D20]"
                                aria-hidden="true"
                              />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Fixed Sidebar Footer */}
      <div className="sidebar-footer shrink-0 p-3 space-y-2.5">
        {!collapsed ? (
          user ? (
            <div className="rounded-xl border border-white/15 bg-black/15 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-extrabold text-[#991B1B] shadow-xs">
                    {(user.username || user.name || "U")
                      .charAt(0)
                      .toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">
                      {user.username || user.name || "User"}
                    </p>
                    <p className="truncate text-[10.5px] font-medium text-white/70">
                      {user.role || "Operator"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => logout()}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="rounded-lg p-1.5 text-white/70 transition-colors duration-150 hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 shrink-0 cursor-pointer motion-reduce:transition-none"
                >
                  <LogOut size={14} />
                </button>
              </div>
            </div>
          ) : (
            <Link
              href="/login"
              onClick={onNavigate}
              className="flex items-center justify-between rounded-xl border border-white/20 bg-white/10 px-3 py-2.5 text-xs font-semibold text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none"
            >
              <span className="flex items-center gap-2">
                <LogIn size={15} />
                <span>Staff Login</span>
              </span>
              <ChevronRight size={14} className="text-white/75" />
            </Link>
          )
        ) : (
          <div
            title={
              user ? user.username || user.name || "User" : "Staff Login"
            }
            className="flex justify-center"
          >
            {user ? (
              <button
                type="button"
                onClick={() => logout()}
                title={`Signed in as ${user.username || user.name}. Click to sign out.`}
                className="flex size-8 cursor-pointer items-center justify-center rounded-lg bg-white text-xs font-extrabold text-[#A11D20] shadow-xs transition-colors duration-150 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none"
              >
                {(user.username || user.name || "U").charAt(0).toUpperCase()}
              </button>
            ) : (
              <Link
                href="/login"
                onClick={onNavigate}
                title="Staff Login"
                className="flex size-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white transition-colors duration-150 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none"
              >
                <LogIn size={16} />
              </Link>
            )}
          </div>
        )}

        {!collapsed && (
          <p className="text-center text-[10px] font-medium tracking-wide text-white/55">
            Developed by Code Blaza Technology
          </p>
        )}
      </div>
    </aside>
  );
}
