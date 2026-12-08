import { create } from "zustand";
import { toast } from "sonner";
import { checkCurrentUserPermission } from "@/features/permissions/permission-utils";
import type { StockNotification, NotificationType } from "@/features/notifications/notification.types";
import {
  getStoredNotifications,
  saveStoredNotifications,
} from "@/features/notifications/notification-storage";
import { formatDateTime } from "@/features/inventory/inventory.types";
import type { InventoryUnit } from "@/features/inventory/inventory.types";

interface AddNotificationParams {
  alertType: NotificationType;
  title: string;
  ingredientId: string;
  ingredientName: string;
  currentStock: number;
  unit: InventoryUnit;
  minStockLevel: number;
}

interface NotificationStore {
  notifications: StockNotification[];
  loaded: boolean;
  loadNotifications: () => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  triggerNotificationCheck: (params: AddNotificationParams) => boolean;
}

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  loaded: false,

  loadNotifications: () => {
    if (typeof window === "undefined") return;
    const items = getStoredNotifications();
    set({ notifications: items, loaded: true });
  },

  markAsRead: (id: string) => {
    if (!checkCurrentUserPermission("notifications.edit")) {
      toast.error("Permission denied: you cannot update notifications.");
      return;
    }
    const { notifications } = get();
    const updated = notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    saveStoredNotifications(updated);
    set({ notifications: updated });
  },

  markAllAsRead: () => {
    if (!checkCurrentUserPermission("notifications.edit")) {
      toast.error("Permission denied: you cannot update notifications.");
      return;
    }
    const { notifications } = get();
    const updated = notifications.map((n) => ({ ...n, read: true }));
    saveStoredNotifications(updated);
    set({ notifications: updated });
  },

  triggerNotificationCheck: (params: AddNotificationParams) => {
    const state = get();
    const current = state.loaded ? state.notifications : getStoredNotifications();

    // Avoid duplicate unread alerts for the same ingredient and stock condition
    const hasDuplicateUnread = current.some(
      (n) =>
        n.ingredientId === params.ingredientId &&
        n.alertType === params.alertType &&
        !n.read
    );

    if (hasDuplicateUnread) {
      return false;
    }

    const { iso, readable } = formatDateTime();
    const newNotification: StockNotification = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      alertType: params.alertType,
      title: params.title,
      ingredientId: params.ingredientId,
      ingredientName: params.ingredientName,
      currentStock: params.currentStock,
      unit: params.unit,
      minStockLevel: params.minStockLevel,
      read: false,
      date: readable,
      createdAt: iso,
    };

    const updated = [newNotification, ...current];
    saveStoredNotifications(updated);
    set({ notifications: updated, loaded: true });
    return true;
  },
}));
