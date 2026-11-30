import type { InventoryUnit } from "../inventory/inventory.types";

export type NotificationType = "Low Stock" | "Out of Stock" | "Stock Restored";

export interface StockNotification {
  id: string;
  alertType: NotificationType;
  title: string;
  ingredientId: string;
  ingredientName: string;
  currentStock: number;
  unit: InventoryUnit;
  minStockLevel: number;
  read: boolean;
  date: string; // Readable formatted string
  createdAt: string; // ISO string
}
