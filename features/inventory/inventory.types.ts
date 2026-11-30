export type InventoryCategory =
  | "Grains"
  | "Vegetables"
  | "Meat"
  | "Dairy"
  | "Spices"
  | "Oil"
  | "Other";

export const INVENTORY_CATEGORIES: InventoryCategory[] = [
  "Grains",
  "Vegetables",
  "Meat",
  "Dairy",
  "Spices",
  "Oil",
  "Other",
];

export type InventoryUnit =
  | "kg"
  | "g"
  | "L"
  | "ml"
  | "pcs"
  | "packets"
  | "bags";

export const INVENTORY_UNITS: InventoryUnit[] = [
  "kg",
  "g",
  "L"  ,
  "ml",
  "pcs",
  "packets",
  "bags",
];

export type StockStatus = "In Stock" | "Low Stock" | "Out of Stock";

export type StockMovementType = "Stock In" | "Stock Out";

export type StockInReason = "Purchase" | "Restock" | "Stock Correction" | "Initial Stock";
export const STOCK_IN_REASONS: StockInReason[] = [
  "Purchase",
  "Restock",
  "Stock Correction",
];

export type StockOutReason =
  | "Food Preparation"
  | "Spoilage"
  | "Damage"
  | "Stock Correction";
export const STOCK_OUT_REASONS: StockOutReason[] = [
  "Food Preparation",
  "Spoilage",
  "Damage",
  "Stock Correction",
];

export interface InventoryItem {
  id: string;
  name: string;
  category: InventoryCategory;
  currentStock: number;
  unit: InventoryUnit;
  minStockLevel: number;
  status: StockStatus;
  lastUpdated: string; // Formatted date string
  lastUpdatedAt: string; // ISO string
  notes?: string;
}

export interface StockMovementRecord {
  id: string;
  ingredientId: string;
  ingredientName: string;
  movementType: StockMovementType;
  quantityChanged: number;
  previousStock: number;
  newStock: number;
  unit: InventoryUnit;
  reason: string;
  notes?: string;
  date: string; // Formatted date
  createdAt: string; // ISO string
}

export function calculateStockStatus(
  currentStock: number,
  minStockLevel: number
): StockStatus {
  if (currentStock <= 0) {
    return "Out of Stock";
  }
  if (minStockLevel <= 0) {
    return "In Stock";
  }
  if (currentStock <= minStockLevel) {
    return "Low Stock";
  }
  return "In Stock";
}

export function formatDateTime(date: Date = new Date()): {
  iso: string;
  readable: string;
} {
  return {
    iso: date.toISOString(),
    readable: date.toLocaleString("en-IN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    }),
  };
}
