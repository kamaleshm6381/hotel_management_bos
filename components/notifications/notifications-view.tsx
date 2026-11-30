"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ExternalLink,
  Clock,
  Layers,
  ArrowRight,
  Calendar,
} from "lucide-react";

import { useNotificationStore } from "@/stores/notification.store";
import type { StockNotification } from "@/features/notifications/notification.types";

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function NotificationsView() {
  const notifications = useNotificationStore((state) => state.notifications);
  const loaded = useNotificationStore((state) => state.loaded);
  const loadNotifications = useNotificationStore(
    (state) => state.loadNotifications
  );
  const markAsRead = useNotificationStore((state) => state.markAsRead);
  const markAllAsRead = useNotificationStore((state) => state.markAllAsRead);

  const [filter, setFilter] = useState<"all" | "unread" | "read">("all");

  useEffect(() => {
    if (!loaded) {
      loadNotifications();
    }
  }, [loaded, loadNotifications]);

  const unreadCount = useMemo(() => {
    return notifications.filter((n) => !n.read).length;
  }, [notifications]);

  const readCount = useMemo(() => {
    return notifications.filter((n) => n.read).length;
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === "unread") return !n.read;
      if (filter === "read") return n.read;
      return true;
    });
  }, [notifications, filter]);

  const handleMarkAllRead = () => {
    markAllAsRead();
    toast.success("All notifications marked as read.");
  };

  const getAlertIcon = (type: StockNotification["alertType"]) => {
    switch (type) {
      case "Out of Stock":
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-600">
            <XCircle size={20} />
          </div>
        );
      case "Low Stock":
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-600">
            <AlertTriangle size={20} />
          </div>
        );
      case "Stock Restored":
        return (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-600">
            <CheckCircle2 size={20} />
          </div>
        );
    }
  };

  const getBadgeForType = (type: StockNotification["alertType"]) => {
    switch (type) {
      case "Out of Stock":
        return (
          <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100 border-rose-300 font-medium text-[11px]">
            Out of Stock
          </Badge>
        );
      case "Low Stock":
        return (
          <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 border-amber-300 font-medium text-[11px]">
            Low Stock
          </Badge>
        );
      case "Stock Restored":
        return (
          <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100 border-emerald-300 font-medium text-[11px]">
            Stock Restored
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-xl bg-gradient-to-r from-[#FF7A00] to-[#EA580C] p-5 text-white shadow-md">
        <div>
          <h1 className="text-xl font-bold tracking-tight md:text-2xl flex items-center gap-2">
            <Bell size={22} className="text-white" />
            Stock Notifications & Alerts
          </h1>
          <p className="text-xs text-orange-100 mt-1 flex items-center gap-1.5">
            <Calendar size={14} className="text-orange-200" />
            Real-time warnings when raw materials reach low thresholds or run out of stock
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            onClick={handleMarkAllRead}
            variant="outline"
            className="bg-white/10 hover:bg-white/20 text-white border-white/30 text-xs font-semibold gap-1.5"
          >
            <CheckCheck size={16} />
            Mark All as Read ({unreadCount})
          </Button>
        )}
      </div>

      {/* Main Container */}
      <Card className="border-[#FFEDD5] bg-white shadow-sm">
        <CardHeader className="border-b border-gray-100 pb-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-1 w-fit">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFilter("all")}
                className={`text-xs font-semibold rounded-md h-8 px-3 ${
                  filter === "all"
                    ? "bg-white text-[#9A3412] shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All ({notifications.length})
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFilter("unread")}
                className={`text-xs font-semibold rounded-md h-8 px-3 ${
                  filter === "unread"
                    ? "bg-white text-[#9A3412] shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Unread ({unreadCount})
              </Button>

              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setFilter("read")}
                className={`text-xs font-semibold rounded-md h-8 px-3 ${
                  filter === "read"
                    ? "bg-white text-[#9A3412] shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Read ({readCount})
              </Button>
            </div>

            <Link href="/inventory">
              <Button
                variant="outline"
                size="sm"
                className="border-[#FF7A00] text-[#FF7A00] hover:bg-orange-50 text-xs font-semibold gap-1"
              >
                Open Full Inventory
                <ArrowRight size={14} />
              </Button>
            </Link>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6">
          {filteredNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center text-slate-500">
              <Layers size={36} className="text-slate-300 mb-2" />
              <p className="text-sm font-semibold">No notifications</p>
              <p className="text-xs text-slate-400 max-w-sm mt-1">
                {filter === "unread"
                  ? "Great! You have caught up on all low stock alerts."
                  : "Notifications for low stock, out of stock, and restored stock will appear here."}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotifications.map((notif) => (
                <div
                  key={notif.id}
                  className={`flex flex-col gap-3 rounded-xl border p-4 transition-all sm:flex-row sm:items-center sm:justify-between ${
                    notif.read
                      ? "border-slate-200 bg-white hover:border-slate-300"
                      : "border-orange-200 bg-orange-50/40 hover:border-orange-300 shadow-xs"
                  }`}
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    {getAlertIcon(notif.alertType)}

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4
                          className={`text-sm font-bold truncate ${
                            notif.read ? "text-slate-800" : "text-[#9A3412]"
                          }`}
                        >
                          {notif.title}
                        </h4>
                        {getBadgeForType(notif.alertType)}
                        {!notif.read && (
                          <span className="h-2 w-2 rounded-full bg-[#FF7A00]" />
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                        <span>
                          Ingredient:{" "}
                          <strong className="text-slate-900 font-semibold">
                            {notif.ingredientName}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          Current Stock:{" "}
                          <strong
                            className={
                              notif.currentStock === 0
                                ? "text-rose-600 font-bold"
                                : notif.currentStock <= notif.minStockLevel
                                ? "text-amber-600 font-bold"
                                : "text-emerald-600 font-bold"
                            }
                          >
                            {notif.currentStock} {notif.unit}
                          </strong>
                        </span>
                        <span>•</span>
                        <span>
                          Min Stock Level:{" "}
                          <strong>
                            {notif.minStockLevel} {notif.unit}
                          </strong>
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 text-[11px] text-slate-400 pt-0.5">
                        <Clock size={12} />
                        <span>{notif.date}</span>
                      </div>
                    </div>
                  </div>

                  {/* Notification Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    {!notif.read && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => markAsRead(notif.id)}
                        className="h-8 text-xs text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                      >
                        Mark as Read
                      </Button>
                    )}

                    <Link
                      href={`/inventory?search=${encodeURIComponent(
                        notif.ingredientName
                      )}`}
                    >
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-8 border-[#FF7A00] text-[#FF7A00] hover:bg-orange-50 text-xs font-semibold gap-1.5"
                      >
                        <ExternalLink size={13} />
                        View Inventory
                      </Button>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
