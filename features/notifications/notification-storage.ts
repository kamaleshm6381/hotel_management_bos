import { formatDateTime } from "../inventory/inventory.types";
import type { StockNotification } from "./notification.types";

const NOTIFICATIONS_STORAGE_KEY = "hotel-inventory-notifications";

export function generateInitialSeedNotifications(): StockNotification[] {
  const now = new Date();

  const getDate = (hoursAgo: number): { iso: string; readable: string } => {
    const d = new Date(now.getTime() - hoursAgo * 60 * 60 * 1000);
    return {
      iso: d.toISOString(),
      readable: d.toLocaleString("en-IN", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
      }),
    };
  };

  const t1 = getDate(2);
  const t2 = getDate(6);
  const t3 = getDate(24);

  return [
    {
      id: "notif-1",
      alertType: "Out of Stock",
      title: "Out of Stock: Cooking Oil",
      ingredientId: "inv-3",
      ingredientName: "Cooking Oil",
      currentStock: 0,
      unit: "L",
      minStockLevel: 5,
      read: false,
      date: t1.readable,
      createdAt: t1.iso,
    },
    {
      id: "notif-2",
      alertType: "Low Stock",
      title: "Low Stock Alert: Chicken",
      ingredientId: "inv-2",
      ingredientName: "Chicken",
      currentStock: 3,
      unit: "kg",
      minStockLevel: 5,
      read: false,
      date: t2.readable,
      createdAt: t2.iso,
    },
    {
      id: "notif-3",
      alertType: "Low Stock",
      title: "Low Stock Alert: Mutton",
      ingredientId: "inv-5",
      ingredientName: "Mutton",
      currentStock: 2,
      unit: "kg",
      minStockLevel: 4,
      read: true,
      date: t3.readable,
      createdAt: t3.iso,
    },
  ];
}

export function getStoredNotifications(): StockNotification[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const saved = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!saved) {
      const initial = generateInitialSeedNotifications();
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      const initial = generateInitialSeedNotifications();
      localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    return parsed as StockNotification[];
  } catch {
    return generateInitialSeedNotifications();
  }
}

export function saveStoredNotifications(
  notifications: StockNotification[]
): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(
      NOTIFICATIONS_STORAGE_KEY,
      JSON.stringify(notifications)
    );
  } catch {
    // ignore quota errors
  }
}
