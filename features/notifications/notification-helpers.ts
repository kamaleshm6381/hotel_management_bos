import type {
  NotificationType,
  StockNotification,
} from "@/features/notifications/notification.types";

export type NotificationDateGroup = "Today" | "Yesterday" | "Earlier";

/**
 * Sorts notifications with newest records first using `createdAt` timestamps.
 */
export function sortNotificationsNewestFirst(
  notifications: StockNotification[]
): StockNotification[] {
  return [...notifications].sort((a, b) => {
    const timeA = new Date(a.createdAt).getTime();
    const timeB = new Date(b.createdAt).getTime();
    if (isNaN(timeA) && isNaN(timeB)) return 0;
    if (isNaN(timeA)) return 1;
    if (isNaN(timeB)) return -1;
    return timeB - timeA;
  });
}

/**
 * Groups sorted notifications dynamically into Today, Yesterday, and Earlier
 * based on the current local calendar day.
 */
export function groupNotificationsByDate(
  notifications: StockNotification[],
  nowMs?: number
): { label: NotificationDateGroup; items: StockNotification[] }[] {
  const sorted = sortNotificationsNewestFirst(notifications);
  const reference = nowMs !== undefined ? new Date(nowMs) : new Date();

  const todayStart = new Date(
    reference.getFullYear(),
    reference.getMonth(),
    reference.getDate()
  ).getTime();
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;

  const groups: Record<NotificationDateGroup, StockNotification[]> = {
    Today: [],
    Yesterday: [],
    Earlier: [],
  };

  for (const item of sorted) {
    const time = new Date(item.createdAt).getTime();
    if (!isNaN(time) && time >= todayStart) {
      groups.Today.push(item);
    } else if (!isNaN(time) && time >= yesterdayStart) {
      groups.Yesterday.push(item);
    } else {
      groups.Earlier.push(item);
    }
  }

  const orderedLabels: NotificationDateGroup[] = [
    "Today",
    "Yesterday",
    "Earlier",
  ];

  return orderedLabels
    .filter((label) => groups[label].length > 0)
    .map((label) => ({ label, items: groups[label] }));
}

/**
 * Formats a concise relative timestamp for header popovers using actual notification dates.
 */
export function formatRelativeNotificationTime(
  isoDate: string,
  fallbackReadable: string,
  nowMs?: number
): string {
  const createdTime = new Date(isoDate).getTime();
  if (isNaN(createdTime)) return fallbackReadable;

  const refMs = nowMs ?? Date.now();
  const diffMs = refMs - createdTime;

  if (diffMs < 60 * 1000) return "Just now";
  const diffMins = Math.floor(diffMs / (60 * 1000));
  if (diffMins < 60) return `${diffMins}m ago`;

  const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
  const refDate = new Date(refMs);
  const todayStart = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate()
  ).getTime();
  const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;

  if (createdTime >= todayStart) {
    return `${diffHours}h ago`;
  }
  if (createdTime >= yesterdayStart) {
    return "Yesterday";
  }

  return new Date(createdTime).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
  });
}

export type NotificationVisualTheme = {
  iconBoxClass: string;
  unreadCardClass: string;
  unreadDotClass: string;
  badgeStatus: string;
};

export function getNotificationVisualTheme(
  alertType: NotificationType | string
): NotificationVisualTheme {
  switch (alertType) {
    case "Stock Restored":
      return {
        iconBoxClass:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400",
        unreadCardClass:
          "border-slate-200/95 border-l-3 border-l-emerald-500 bg-emerald-50/35 hover:border-slate-300 dark:border-[#343A40] dark:border-l-emerald-500 dark:bg-emerald-950/15 dark:hover:border-slate-600",
        unreadDotClass: "bg-emerald-500",
        badgeStatus: "Stock Restored",
      };
    case "Low Stock":
      return {
        iconBoxClass:
          "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-400",
        unreadCardClass:
          "border-slate-200/95 border-l-3 border-l-amber-500 bg-amber-50/35 hover:border-slate-300 dark:border-[#343A40] dark:border-l-amber-500 dark:bg-amber-950/15 dark:hover:border-slate-600",
        unreadDotClass: "bg-amber-500",
        badgeStatus: "Low Stock",
      };
    case "Out of Stock":
      return {
        iconBoxClass:
          "border-red-200 bg-red-50 text-red-600 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400",
        unreadCardClass:
          "border-slate-200/95 border-l-3 border-l-[#A11D20] bg-red-50/35 hover:border-slate-300 dark:border-[#343A40] dark:border-l-red-500 dark:bg-red-950/20 dark:hover:border-slate-600",
        unreadDotClass: "bg-[#A11D20] dark:bg-red-400",
        badgeStatus: "Out of Stock",
      };
    default:
      return {
        iconBoxClass:
          "border-slate-200 bg-slate-100 text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300",
        unreadCardClass:
          "border-slate-200/95 border-l-3 border-l-slate-500 bg-slate-50/80 hover:border-slate-300 dark:border-[#343A40] dark:border-l-slate-400 dark:bg-[#252A30]/70 dark:hover:border-slate-600",
        unreadDotClass: "bg-slate-600 dark:bg-slate-300",
        badgeStatus: alertType,
      };
  }
}

export function getNotificationActionLabel(
  notif: Pick<StockNotification, "alertType" | "read">
): string {
  if (notif.read) return "View Details";
  switch (notif.alertType) {
    case "Out of Stock":
      return "Review Stock";
    case "Stock Restored":
      return "View Movement";
    case "Low Stock":
    default:
      return "View Ingredient";
  }
}

export function getNotificationHref(
  notif: Pick<StockNotification, "alertType" | "ingredientName">
): string {
  const search = encodeURIComponent(notif.ingredientName);
  if (notif.alertType === "Stock Restored") {
    return `/inventory?search=${search}&tab=history`;
  }
  return `/inventory?search=${search}`;
}
