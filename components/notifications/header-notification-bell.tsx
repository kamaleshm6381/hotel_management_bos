"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  Clock,
  Layers,
  XCircle,
} from "lucide-react";

import { useNotificationStore } from "@/stores/notification.store";
import type { StockNotification } from "@/features/notifications/notification.types";
import {
  formatRelativeNotificationTime,
  getNotificationHref,
  getNotificationVisualTheme,
  sortNotificationsNewestFirst,
} from "@/features/notifications/notification-helpers";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NOTIFICATIONS_STORAGE_KEY = "hotel-inventory-notifications";
const MAX_POPOVER_ITEMS = 5;

function MiniAlertIcon({
  alertType,
  read,
}: {
  alertType: StockNotification["alertType"];
  read: boolean;
}) {
  const theme = getNotificationVisualTheme(alertType);
  const icon =
    alertType === "Out of Stock" ? (
      <XCircle size={15} />
    ) : alertType === "Low Stock" ? (
      <AlertTriangle size={15} />
    ) : alertType === "Stock Restored" ? (
      <CheckCircle2 size={15} />
    ) : (
      <Bell size={15} />
    );

  return (
    <span
      className={cn(
        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border",
        theme.iconBoxClass,
        read && "opacity-75"
      )}
    >
      {icon}
    </span>
  );
}

/**
 * Global header notification bell with live unread badge (`99+` cap)
 * and anchored dropdown popover showing recent inventory alerts.
 */
export function HeaderNotificationBell() {
  const pathname = usePathname();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const notifications = useNotificationStore((state) => state.notifications);
  const loaded = useNotificationStore((state) => state.loaded);
  const loadNotifications = useNotificationStore(
    (state) => state.loadNotifications
  );
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);

  // Scoping open state by route automatically closes the popover on navigation
  const [openPath, setOpenPath] = useState<string | null>(null);
  const open = openPath === pathname;

  useEffect(() => {
    if (!loaded) {
      loadNotifications();
    }
  }, [loaded, loadNotifications]);

  // Sync updates if notifications change in another browser tab
  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === NOTIFICATIONS_STORAGE_KEY) {
        loadNotifications();
      }
    };
    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, [loadNotifications]);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpenPath(null);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpenPath(null);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const recentNotifications = useMemo(
    () => sortNotificationsNewestFirst(notifications).slice(0, MAX_POPOVER_ITEMS),
    [notifications]
  );

  const badgeLabel = unreadCount > 99 ? "99+" : String(unreadCount);

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        id="header-notifications-trigger"
        type="button"
        aria-expanded={open}
        aria-controls="header-notifications-popover"
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        title={
          unreadCount > 0
            ? `${unreadCount} unread notifications`
            : "Notifications"
        }
        onClick={() => setOpenPath((curr) => (curr === pathname ? null : pathname))}
        className={cn(
          "relative flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
          open
            ? "border-[#A11D20]/45 bg-red-50/75 text-[#A11D20] dark:border-red-500/50 dark:bg-red-950/35 dark:text-red-300"
            : unreadCount > 0
            ? "border-slate-200/90 bg-white text-slate-700 hover:border-[#A11D20]/40 hover:bg-red-50/60 hover:text-[#A11D20] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200 dark:hover:border-red-500/45 dark:hover:bg-red-950/30 dark:hover:text-red-400"
            : "border-transparent bg-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:border-[#343A40] dark:hover:bg-[#252A30] dark:hover:text-slate-200"
        )}
      >
        <Bell size={17} aria-hidden="true" />

        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#A11D20] px-1 text-[9.5px] font-bold leading-none text-white ring-2 ring-white financial-value dark:bg-[#DC2626] dark:ring-[#1E2226]"
          >
            {badgeLabel}
          </span>
        )}
      </button>

      {open && (
        <div
          id="header-notifications-popover"
          role="dialog"
          aria-modal="false"
          aria-label="Recent stock notifications"
          className="animate-panel-enter motion-reduce:animate-none fixed inset-x-3 top-[3.75rem] z-50 flex max-h-[min(430px,calc(100dvh-5rem))] flex-col overflow-hidden rounded-xl border border-slate-200/95 bg-white shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[376px] dark:border-[#343A40] dark:bg-[#1E2226]"
        >
          {/* Popover Header */}
          <div className="shrink-0 flex items-center justify-between gap-2 border-b border-slate-200/80 bg-slate-50/80 px-4 py-2.5 dark:border-[#343A40] dark:bg-[#191C20]">
            <div className="flex items-center gap-2">
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                Notifications
              </p>
              {unreadCount > 0 ? (
                <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-[10px] font-bold text-[#A11D20] financial-value dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                  {unreadCount} Unread
                </span>
              ) : (
                <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
                  All Read
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllAsRead}
                className="inline-flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-1 text-[11px] font-semibold text-[#A11D20] transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:text-red-400 dark:hover:bg-red-950/35"
              >
                <CheckCheck size={12} />
                <span>Mark all read</span>
              </button>
            )}
          </div>

          {/* Latest 3-5 Notifications */}
          <div className="erp-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {recentNotifications.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
                <Layers
                  size={26}
                  className="mb-2 text-slate-300 dark:text-slate-600"
                />
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  No stock notifications
                </p>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                  Inventory alerts will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-[#343A40]/70">
                {recentNotifications.map((notif) => {
                  const theme = getNotificationVisualTheme(notif.alertType);
                  const relativeTime = formatRelativeNotificationTime(
                    notif.createdAt,
                    notif.date
                  );
                  const href = getNotificationHref(notif);

                  return (
                    <div
                      key={notif.id}
                      className={cn(
                        "group relative flex items-start gap-2.5 px-3.5 py-2.5 transition-colors duration-150 motion-reduce:transition-none",
                        notif.read
                          ? "bg-white hover:bg-slate-50/80 dark:bg-[#1E2226] dark:hover:bg-[#252A30]/70"
                          : "bg-slate-50/75 hover:bg-slate-100/75 dark:bg-[#22272C] dark:hover:bg-[#292F36]"
                      )}
                    >
                      <Link
                        href={href}
                        onClick={() => {
                          if (!notif.read) {
                            markAsRead(notif.id);
                          }
                          setOpenPath(null);
                        }}
                        className="flex min-w-0 flex-1 items-start gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20]"
                      >
                        <MiniAlertIcon
                          alertType={notif.alertType}
                          read={notif.read}
                        />

                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            {!notif.read && (
                              <span
                                className={cn(
                                  "h-1.5 w-1.5 shrink-0 rounded-full",
                                  theme.unreadDotClass
                                )}
                                title="Unread"
                              />
                            )}
                            <p
                              className={cn(
                                "truncate text-xs",
                                notif.read
                                  ? "font-medium text-slate-700 dark:text-slate-200"
                                  : "font-bold text-slate-900 dark:text-white"
                              )}
                            >
                              {notif.title}
                            </p>
                          </div>

                          <p className="truncate text-[11px] text-slate-500 financial-value dark:text-slate-400">
                            {notif.alertType} · {notif.currentStock} {notif.unit}{" "}
                            (Min {notif.minStockLevel} {notif.unit})
                          </p>

                          <div className="flex items-center gap-1 text-[10.5px] text-slate-400 dark:text-slate-500 financial-value">
                            <Clock size={10} />
                            <span>{relativeTime}</span>
                          </div>
                        </div>
                      </Link>

                      {!notif.read && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            markAsRead(notif.id);
                          }}
                          title="Mark as read"
                          aria-label={`Mark ${notif.title} as read`}
                          className="mt-0.5 flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md border border-slate-200/80 bg-white text-slate-500 transition-colors hover:border-[#A11D20]/45 hover:bg-red-50 hover:text-[#A11D20] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-400 dark:hover:border-red-500/45 dark:hover:bg-red-950/35 dark:hover:text-red-300"
                        >
                          <Check size={12} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Popover Footer */}
          <div className="shrink-0 border-t border-slate-200/80 bg-slate-50/75 p-2.5 dark:border-[#343A40] dark:bg-[#191C20]">
            <Button
              asChild
              variant="outline"
              size="sm"
              onClick={() => setOpenPath(null)}
              className="h-8.5 w-full justify-center gap-1.5 border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:border-[#A11D20]/45 hover:bg-red-50/60 hover:text-[#A11D20] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-100 dark:hover:border-red-500/45 dark:hover:bg-red-950/35 dark:hover:text-red-300"
            >
              <Link href="/notifications">
                <span>View All Notifications</span>
                <ArrowRight size={13} />
              </Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
