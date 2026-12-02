"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Bell,
  Check,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Clock,
  Layers,
  ArrowRight,
} from "lucide-react";

import { useNotificationStore } from "@/stores/notification.store";
import type { StockNotification } from "@/features/notifications/notification.types";
import {
  getNotificationActionLabel,
  getNotificationHref,
  getNotificationVisualTheme,
  groupNotificationsByDate,
  sortNotificationsNewestFirst,
} from "@/features/notifications/notification-helpers";

import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

function AlertTypeIcon({
  alertType,
  read,
}: {
  alertType: StockNotification["alertType"];
  read: boolean;
}) {
  const theme = getNotificationVisualTheme(alertType);

  const iconEl =
    alertType === "Out of Stock" ? (
      <XCircle size={18} />
    ) : alertType === "Low Stock" ? (
      <AlertTriangle size={18} />
    ) : alertType === "Stock Restored" ? (
      <CheckCircle2 size={18} />
    ) : (
      <Bell size={18} />
    );

  return (
    <div
      className={cn(
        "flex h-9.5 w-9.5 shrink-0 items-center justify-center rounded-xl border transition-opacity duration-150",
        theme.iconBoxClass,
        read && "opacity-75"
      )}
    >
      {iconEl}
    </div>
  );
}

export function NotificationsView() {
  const notifications = useNotificationStore((state) => state.notifications);
  const loaded = useNotificationStore((state) => state.loaded);
  const loadNotifications = useNotificationStore(
    (state) => state.loadNotifications
  );
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");

  useEffect(() => {
    if (!loaded) {
      loadNotifications();
    }
  }, [loaded, loadNotifications]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const readCount = useMemo(
    () => notifications.filter((n) => n.read).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    const filtered = notifications.filter((n) => {
      if (filter === "unread") return !n.read;
      if (filter === "read") return n.read;
      return true;
    });
    return sortNotificationsNewestFirst(filtered);
  }, [notifications, filter]);

  const groupedNotifications = useMemo(() => {
    if (!isClient) {
      return filteredNotifications.length > 0
        ? [{ label: "Earlier" as const, items: filteredNotifications }]
        : [];
    }
    return groupNotificationsByDate(filteredNotifications);
  }, [filteredNotifications, isClient]);

  const handleMarkAllRead = () => {
    if (unreadCount === 0) return;
    markAllAsRead();
    toast.success("All notifications marked as read.");
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Page Header */}
      <PageHeader
        title="Stock Notifications & Alerts"
        description="Monitor kitchen stock warnings, out-of-stock alerts, and restocked raw materials."
        icon={<Bell size={19} />}
        className="pb-3.5"
        badge={
          unreadCount > 0 ? (
            <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-bold text-[#A11D20] financial-value dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              {unreadCount} Unread
            </span>
          ) : (
            <span className="inline-flex items-center rounded-full border border-emerald-200/80 bg-emerald-50/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-300">
              All Caught Up
            </span>
          )
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={unreadCount === 0}
              onClick={handleMarkAllRead}
              className="h-9 gap-1.5 font-semibold"
            >
              <CheckCheck
                size={15}
                className="text-[#A11D20] dark:text-red-400"
              />
              <span>
                Mark All as Read{unreadCount > 0 ? ` (${unreadCount})` : ""}
              </span>
            </Button>

            <Button
              asChild
              size="sm"
              className="h-9 gap-1.5 bg-[#A11D20] px-3.5 font-semibold text-white shadow-xs hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
            >
              <Link href="/inventory">
                <span>Open Inventory</span>
                <ArrowRight size={14} />
              </Link>
            </Button>
          </div>
        }
      />

      {/* Notifications Card */}
      <div className="stat-card-erp overflow-hidden">
        {/* Filter Header Bar */}
        <div className="flex flex-col gap-3 border-b border-slate-200/80 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5 dark:border-[#343A40]">
          <div
            className="flex w-fit items-center gap-1 rounded-xl border border-slate-200 bg-slate-50/80 p-1 dark:border-[#343A40] dark:bg-[#141619]"
            role="tablist"
            aria-label="Filter notifications"
          >
            {(
              [
                { id: "all", label: "All", count: notifications.length },
                { id: "unread", label: "Unread", count: unreadCount },
                { id: "read", label: "Read", count: readCount },
              ] as const
            ).map((tab) => {
              const active = filter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilter(tab.id)}
                  className={cn(
                    "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                    active
                      ? "bg-[#A11D20] text-white shadow-xs dark:bg-[#B91C1C]"
                      : "text-slate-600 hover:bg-white/70 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#1E2226] dark:hover:text-white"
                  )}
                >
                  <span className="financial-value">
                    {tab.label} ({tab.count})
                  </span>
                </button>
              );
            })}
          </div>

          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing{" "}
            <span className="font-semibold text-slate-800 dark:text-slate-100 financial-value">
              {filteredNotifications.length}
            </span>{" "}
            {filteredNotifications.length === 1 ? "alert" : "alerts"}
          </p>
        </div>

        {/* Notifications List (Grouped by Date) */}
        <div className="p-4 sm:p-5">
          {groupedNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-14 text-center dark:border-[#343A40]">
              <Layers
                size={32}
                className="mb-2.5 text-slate-300 dark:text-slate-600"
              />
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                No notifications
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
                {filter === "unread"
                  ? "All caught up! You have reviewed all low-stock and out-of-stock alerts."
                  : "Notifications for low stock, out of stock, and restored stock will appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedNotifications.map((group) => (
                <section key={group.label} className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 px-0.5">
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {group.label}
                    </h2>
                    <span className="text-[11px] font-medium text-slate-400 financial-value dark:text-slate-500">
                      {group.items.length}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {group.items.map((notif) => {
                      const theme = getNotificationVisualTheme(notif.alertType);
                      const actionLabel = getNotificationActionLabel(notif);
                      const href = getNotificationHref(notif);

                      return (
                        <div
                          key={notif.id}
                          className={cn(
                            "flex flex-col gap-3 rounded-xl border p-3.5 transition-colors duration-150 motion-reduce:transition-none sm:flex-row sm:items-center sm:justify-between sm:p-4",
                            notif.read
                              ? "border-slate-200/80 bg-white hover:border-slate-300 dark:border-[#343A40] dark:bg-[#1E2226] dark:hover:border-slate-600"
                              : theme.unreadCardClass
                          )}
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <AlertTypeIcon
                              alertType={notif.alertType}
                              read={notif.read}
                            />

                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                {!notif.read && (
                                  <span
                                    className={cn(
                                      "h-2 w-2 shrink-0 rounded-full",
                                      theme.unreadDotClass
                                    )}
                                    title="Unread notification"
                                  />
                                )}
                                <h3
                                  className={cn(
                                    "truncate text-sm",
                                    notif.read
                                      ? "font-semibold text-slate-700 dark:text-slate-200"
                                      : "font-bold text-slate-900 dark:text-white"
                                  )}
                                >
                                  {notif.title}
                                </h3>
                                <StatusBadge
                                  status={theme.badgeStatus}
                                  size="xs"
                                />
                              </div>

                              <div
                                className={cn(
                                  "flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs",
                                  notif.read
                                    ? "text-slate-500 dark:text-slate-400"
                                    : "text-slate-600 dark:text-slate-300"
                                )}
                              >
                                <span>
                                  Ingredient:{" "}
                                  <strong
                                    className={cn(
                                      "font-semibold",
                                      notif.read
                                        ? "text-slate-700 dark:text-slate-200"
                                        : "text-slate-900 dark:text-white"
                                    )}
                                  >
                                    {notif.ingredientName}
                                  </strong>
                                </span>
                                <span className="text-slate-300 dark:text-slate-600">
                                  •
                                </span>
                                <span className="financial-value">
                                  Current Stock:{" "}
                                  <strong
                                    className={cn(
                                      "font-bold",
                                      notif.currentStock === 0
                                        ? "text-red-600 dark:text-red-400"
                                        : notif.currentStock <=
                                          notif.minStockLevel
                                        ? "text-amber-600 dark:text-amber-400"
                                        : "text-emerald-600 dark:text-emerald-400"
                                    )}
                                  >
                                    {notif.currentStock} {notif.unit}
                                  </strong>
                                </span>
                                <span className="text-slate-300 dark:text-slate-600">
                                  •
                                </span>
                                <span className="financial-value">
                                  Min Level:{" "}
                                  <strong className="font-semibold text-slate-700 dark:text-slate-300">
                                    {notif.minStockLevel} {notif.unit}
                                  </strong>
                                </span>
                              </div>

                              <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-slate-400 dark:text-slate-500 financial-value">
                                <Clock size={12} />
                                <span>{notif.date}</span>
                              </div>
                            </div>
                          </div>

                          {/* Context-Aware Actions */}
                          <div className="flex shrink-0 items-center gap-2 self-end sm:self-center">
                            {!notif.read && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => markAsRead(notif.id)}
                                className="h-8 gap-1 text-xs font-medium text-slate-600 hover:bg-white/80 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#252A30]"
                              >
                                <Check size={13} />
                                <span>Mark as Read</span>
                              </Button>
                            )}

                            <Button
                              asChild
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                if (!notif.read) {
                                  markAsRead(notif.id);
                                }
                              }}
                              className="h-8 gap-1.5 border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:border-[#A11D20]/45 hover:bg-red-50/60 hover:text-[#A11D20] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200 dark:hover:border-red-500/50 dark:hover:bg-red-950/35 dark:hover:text-red-300"
                            >
                              <Link href={href}>
                                <ExternalLink size={13} />
                                <span>{actionLabel}</span>
                              </Link>
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
