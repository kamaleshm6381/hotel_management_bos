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
  Users,
} from "lucide-react";
import { useNotificationStore } from "@/stores/notification.store";
import { useAuthStore } from "@/stores/auth.store";
import { useFeatureControlsStore } from "@/stores/feature-controls.store";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { canAccessRoute } from "@/features/permissions/permission-utils";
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

type NavItem = {
  label: string;
  icon: React.ComponentType<{
    size?: number;
    strokeWidth?: number;
    className?: string;
  }>;
  href: string;
  description: string;
  badge?: boolean;
  isProminentPos?: boolean;
  isReportsParent?: boolean;
};

type NavGroup = {
  id: string;
  label: string;
  items: NavItem[];
};

const NAV_GROUPS: NavGroup[] = [
  {
    id: "workspace",
    label: "WORKSPACE",
    items: [
      {
        label: "Billing Overview",
        icon: ChartColumnIncreasing,
        href: "/overview",
        description: "Sales & performance analytics",
      },
      {
        label: "Billing Counter",
        icon: ReceiptText,
        href: "/pos",
        description: "Create bills & process payments",
        isProminentPos: true,
      },
    ],
  },
  {
    id: "operations",
    label: "RESTAURANT OPERATIONS",
    items: [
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
        label: "Bill History",
        icon: History,
        href: "/bills",
        description: "Invoices & settlement records",
      },
    ],
  },
  {
    id: "management",
    label: "MANAGEMENT",
    items: [
      {
        label: "Reports",
        icon: BarChart3,
        href: "/reports",
        description: "Financial, item & tax analytics",
        isReportsParent: true,
      },
      {
        label: "User Management",
        icon: Users,
        href: "/users",
        description: "Manage staff accounts & roles",
      },
      {
        label: "Notifications",
        icon: Bell,
        href: "/notifications",
        description: "Stock alerts & updates",
        badge: true,
      },
      {
        label: "Settings",
        icon: Settings,
        href: "/settings",
        description: "Display & system preferences",
      },
    ],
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

  const roles = useRoleManagementStore((state) => state.roles);
  const rolesLoaded = useRoleManagementStore((state) => state.loaded);
  const loadRoles = useRoleManagementStore((state) => state.loadRoles);

  const featureConfig = useFeatureControlsStore((state) => state.config);
  const featuresLoaded = useFeatureControlsStore((state) => state.loaded);
  const loadFeatures = useFeatureControlsStore((state) => state.loadFeatures);

  useEffect(() => {
    if (!loaded) {
      loadNotifications();
    }
    if (!authLoaded) {
      loadUser();
    }
    if (!rolesLoaded) {
      loadRoles();
    }
    if (!featuresLoaded) {
      loadFeatures();
    }
  }, [
    loaded,
    loadNotifications,
    authLoaded,
    loadUser,
    rolesLoaded,
    loadRoles,
    featuresLoaded,
    loadFeatures,
  ]);

  const permittedGroups = useMemo(() => {
    if (!authLoaded || !rolesLoaded || !featuresLoaded) return [];
    return NAV_GROUPS.map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        canAccessRoute(user, item.href, roles, featureConfig)
      ),
    })).filter((group) => group.items.length > 0);
  }, [authLoaded, rolesLoaded, featuresLoaded, user, roles, featureConfig]);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const isReportsRoute = REPORT_NAV_ITEMS.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`)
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
          "flex h-14 shrink-0 items-center border-b border-white/15 px-3.5",
          collapsed ? "justify-center" : "gap-2.5"
        )}
      >
        <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white keep-white p-1 shadow-xs ring-1 ring-white/25 transition-transform duration-200 hover:scale-105 motion-reduce:transition-none">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={BRAND_LOGO_SRC}
            alt="EveryKadai Logo"
            className="h-full w-full object-contain"
          />
        </div>

        {!collapsed && (
          <div className="min-w-0 flex-1">
            <h1 className="flex items-center gap-1 text-[14px] font-bold tracking-tight leading-none text-white">
              <span>EVERY</span>
              <span className="text-red-200">KADAI</span>
            </h1>
            <p className="mt-1 truncate text-[11px] font-medium leading-none text-white/75">
              Restaurant Billing &amp; POS
            </p>
          </div>
        )}
      </div>

      {/* Scrollable Grouped Navigation */}
      <nav
        className={cn(
          "sidebar-scroll min-h-0 flex-1 overflow-y-auto px-2.5 py-3 space-y-4",
          collapsed && "space-y-2.5 pt-3"
        )}
        aria-label="Primary Sidebar Navigation"
      >
        {permittedGroups.length === 0 && !collapsed && (
          <p className="px-3 py-2 text-xs text-white/65">
            No permitted modules for this role.
          </p>
        )}

        {permittedGroups.map((group, groupIndex) => (
          <div
            key={group.id}
            className={cn(
              "space-y-1",
              collapsed && groupIndex > 0 && "border-t border-white/15 pt-2.5"
            )}
          >
            {!collapsed && (
              <p className="px-2.5 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/55">
                {group.label}
              </p>
            )}

            {group.items.map((item) => {
              const Icon = item.icon;

              if (item.isReportsParent) {
                if (collapsed) {
                  return (
                    <Link
                      key={item.href}
                      href="/reports"
                      title="Reports & Analytics"
                      aria-label="Reports"
                      aria-current={isReportsRoute ? "page" : undefined}
                      onClick={onNavigate}
                      className={cn(
                        "group relative flex min-h-10 w-full items-center justify-center rounded-lg px-2 py-2 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none",
                        isReportsRoute
                          ? "bg-white font-semibold text-[#A11D20] shadow-xs"
                          : "font-medium text-white/85 hover:bg-white/[0.12] hover:text-white"
                      )}
                    >
                      <BarChart3
                        size={16}
                        strokeWidth={isReportsRoute ? 2.2 : 1.85}
                        className={cn(
                          "transition-colors duration-150",
                          isReportsRoute
                            ? "text-[#A11D20]"
                            : "text-white/85 group-hover:text-white"
                        )}
                      />
                    </Link>
                  );
                }

                return (
                  <div key={item.href} className="space-y-1">
                    <button
                      type="button"
                      onClick={toggleReportsDropdown}
                      aria-expanded={reportsExpanded}
                      aria-controls="sidebar-reports-submenu"
                      className={cn(
                        "group relative flex min-h-10 w-full cursor-pointer items-center justify-start gap-2.5 rounded-lg px-3 py-2 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none",
                        isReportsRoute
                          ? "bg-white/[0.16] font-semibold text-white"
                          : "font-medium text-white/85 hover:bg-white/[0.12] hover:text-white"
                      )}
                    >
                      <BarChart3
                        size={16}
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
                                  ? "bg-white font-semibold text-[#A11D20] shadow-xs"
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
                );
              }

              const isActive =
                item.href === "/settings"
                  ? pathname === item.href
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
                  className={cn(
                    "group relative flex min-h-10 w-full items-center rounded-lg py-2 text-xs transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none",
                    collapsed
                      ? "justify-center px-2"
                      : "justify-start gap-2.5 px-3",
                    isActive
                      ? "bg-white font-semibold text-[#A11D20] shadow-xs"
                      : item.isProminentPos
                        ? "border border-white/25 bg-white/[0.13] font-semibold text-white hover:bg-white/[0.22]"
                        : "font-medium text-white/85 hover:bg-white/[0.12] hover:text-white"
                  )}
                >
                  <div className="relative shrink-0">
                    <Icon
                      size={16}
                      strokeWidth={isActive || item.isProminentPos ? 2.2 : 1.85}
                      className={cn(
                        "transition-colors duration-150",
                        isActive
                          ? "text-[#A11D20]"
                          : item.isProminentPos
                            ? "text-white"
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

                      {item.isProminentPos && (
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[9.5px] font-bold uppercase tracking-wider leading-none",
                            isActive
                              ? "bg-[#A11D20] text-white"
                              : "bg-white/20 text-white"
                          )}
                        >
                          POS
                        </span>
                      )}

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

                      {isActive && !showBadge && !item.isProminentPos && (
                        <ChevronRight
                          size={14}
                          className="shrink-0 text-[#A11D20]/70"
                        />
                      )}
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Fixed Sidebar Footer */}
      <div className="sidebar-footer shrink-0 space-y-2.5 p-3">
        {!collapsed ? (
          user ? (
            <div className="rounded-xl border border-white/15 bg-black/15 p-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-xs font-extrabold text-[#A11D20] shadow-xs">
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
                  className="shrink-0 cursor-pointer rounded-lg p-1.5 text-white/70 transition-colors duration-150 hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 motion-reduce:transition-none"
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
            title={user ? user.username || user.name || "User" : "Staff Login"}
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
