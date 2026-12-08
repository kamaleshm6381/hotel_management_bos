import { create } from "zustand";
import { toast } from "sonner";
import { checkCurrentUserPermission } from "@/features/permissions/permission-utils";
import {
  calculateStockStatus,
  formatDateTime,
  type InventoryCategory,
  type InventoryItem,
  type InventoryUnit,
  type StockMovementRecord,
} from "@/features/inventory/inventory.types";
import {
  getStoredInventory,
  getStoredStockHistory,
  saveStoredInventory,
  saveStoredStockHistory,
} from "@/features/inventory/inventory-storage";
import { useNotificationStore } from "@/stores/notification.store";

export interface AddIngredientInput {
  name: string;
  category: InventoryCategory;
  unit: InventoryUnit;
  initialStock: number;
  minStockLevel: number;
  notes?: string;
}

export interface EditIngredientInput {
  name: string;
  category: InventoryCategory;
  unit: InventoryUnit;
  minStockLevel: number;
  notes?: string;
}

interface InventoryStore {
  ingredients: InventoryItem[];
  history: StockMovementRecord[];
  loaded: boolean;
  loadInventory: () => void;
  addIngredient: (input: AddIngredientInput) => InventoryItem | null;
  editIngredient: (id: string, input: EditIngredientInput) => void;
  deleteIngredient: (id: string) => void;
  addStock: (
    id: string,
    quantity: number,
    reason: string,
    notes?: string
  ) => { success: boolean; error?: string };
  reduceStock: (
    id: string,
    quantity: number,
    reason: string,
    notes?: string
  ) => { success: boolean; error?: string };
}

export const useInventoryStore = create<InventoryStore>((set, get) => ({
  ingredients: [],
  history: [],
  loaded: false,

  loadInventory: () => {
    if (typeof window === "undefined") return;
    const items = getStoredInventory();
    const history = getStoredStockHistory();
    set({ ingredients: items, history, loaded: true });
  },

  addIngredient: (input: AddIngredientInput) => {
    if (!checkCurrentUserPermission("inventory.create")) {
      toast.error("Permission denied: you cannot create inventory items.");
      return null;
    }
    const state = get();
    const current = state.loaded ? state.ingredients : getStoredInventory();
    const currentHistory = state.loaded ? state.history : getStoredStockHistory();

    const { iso, readable } = formatDateTime();
    const id = `inv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
    const initialStock = Math.max(0, input.initialStock || 0);
    const minStockLevel = Math.max(0, input.minStockLevel || 0);
    const status = calculateStockStatus(initialStock, minStockLevel);

    const newItem: InventoryItem = {
      id,
      name: input.name.trim(),
      category: input.category,
      unit: input.unit,
      currentStock: initialStock,
      minStockLevel,
      status,
      lastUpdated: readable,
      lastUpdatedAt: iso,
      notes: input.notes?.trim() || undefined,
    };

    let updatedHistory = currentHistory;
    if (initialStock > 0) {
      const historyRecord: StockMovementRecord = {
        id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        ingredientId: id,
        ingredientName: newItem.name,
        movementType: "Stock In",
        quantityChanged: initialStock,
        previousStock: 0,
        newStock: initialStock,
        unit: newItem.unit,
        reason: "Initial Stock",
        notes: input.notes?.trim() || "Initial stock added during creation",
        date: readable,
        createdAt: iso,
      };
      updatedHistory = [historyRecord, ...currentHistory];
      saveStoredStockHistory(updatedHistory);
    }

    const updatedIngredients = [newItem, ...current];
    saveStoredInventory(updatedIngredients);

    set({
      ingredients: updatedIngredients,
      history: updatedHistory,
      loaded: true,
    });

    // Check notifications
    const triggerNotif = useNotificationStore.getState().triggerNotificationCheck;
    if (status === "Out of Stock") {
      triggerNotif({
        alertType: "Out of Stock",
        title: `Out of Stock: ${newItem.name}`,
        ingredientId: newItem.id,
        ingredientName: newItem.name,
        currentStock: newItem.currentStock,
        unit: newItem.unit,
        minStockLevel: newItem.minStockLevel,
      });
    } else if (status === "Low Stock") {
      triggerNotif({
        alertType: "Low Stock",
        title: `Low Stock Alert: ${newItem.name}`,
        ingredientId: newItem.id,
        ingredientName: newItem.name,
        currentStock: newItem.currentStock,
        unit: newItem.unit,
        minStockLevel: newItem.minStockLevel,
      });
    }

    return newItem;
  },

  editIngredient: (id: string, input: EditIngredientInput) => {
    if (!checkCurrentUserPermission("inventory.edit")) {
      toast.error("Permission denied: you cannot edit inventory items.");
      return;
    }
    const state = get();
    const current = state.loaded ? state.ingredients : getStoredInventory();
    const item = current.find((i) => i.id === id);
    if (!item) return;

    const { iso, readable } = formatDateTime();
    const minStockLevel = Math.max(0, input.minStockLevel || 0);
    const oldStatus = item.status;
    const newStatus = calculateStockStatus(item.currentStock, minStockLevel);

    const updatedItem: InventoryItem = {
      ...item,
      name: input.name.trim(),
      category: input.category,
      unit: input.unit,
      minStockLevel,
      status: newStatus,
      lastUpdated: readable,
      lastUpdatedAt: iso,
      notes: input.notes?.trim() || undefined,
    };

    const updated = current.map((i) => (i.id === id ? updatedItem : i));
    saveStoredInventory(updated);
    set({ ingredients: updated });

    // Check notifications if status transitioned
    const triggerNotif = useNotificationStore.getState().triggerNotificationCheck;
    if (newStatus === "Out of Stock" && oldStatus !== "Out of Stock") {
      triggerNotif({
        alertType: "Out of Stock",
        title: `Out of Stock: ${updatedItem.name}`,
        ingredientId: updatedItem.id,
        ingredientName: updatedItem.name,
        currentStock: updatedItem.currentStock,
        unit: updatedItem.unit,
        minStockLevel: updatedItem.minStockLevel,
      });
    } else if (newStatus === "Low Stock" && oldStatus !== "Low Stock") {
      triggerNotif({
        alertType: "Low Stock",
        title: `Low Stock Alert: ${updatedItem.name}`,
        ingredientId: updatedItem.id,
        ingredientName: updatedItem.name,
        currentStock: updatedItem.currentStock,
        unit: updatedItem.unit,
        minStockLevel: updatedItem.minStockLevel,
      });
    } else if (newStatus === "In Stock" && oldStatus !== "In Stock") {
      triggerNotif({
        alertType: "Stock Restored",
        title: `Stock Restored: ${updatedItem.name}`,
        ingredientId: updatedItem.id,
        ingredientName: updatedItem.name,
        currentStock: updatedItem.currentStock,
        unit: updatedItem.unit,
        minStockLevel: updatedItem.minStockLevel,
      });
    }
  },

  deleteIngredient: (id: string) => {
    if (!checkCurrentUserPermission("inventory.delete")) {
      toast.error("Permission denied: you cannot delete inventory items.");
      return;
    }
    const state = get();
    const current = state.loaded ? state.ingredients : getStoredInventory();
    const updated = current.filter((i) => i.id !== id);
    saveStoredInventory(updated);
    set({ ingredients: updated });
  },

  addStock: (id: string, quantity: number, reason: string, notes?: string) => {
    if (!checkCurrentUserPermission("inventory.adjust")) {
      return { success: false, error: "Permission denied: you cannot adjust inventory stock." };
    }
    if (quantity <= 0) {
      return { success: false, error: "Quantity to add must be greater than zero." };
    }

    const state = get();
    const current = state.loaded ? state.ingredients : getStoredInventory();
    const currentHistory = state.loaded ? state.history : getStoredStockHistory();

    const item = current.find((i) => i.id === id);
    if (!item) {
      return { success: false, error: "Ingredient not found." };
    }

    const { iso, readable } = formatDateTime();
    const previousStock = item.currentStock;
    const newStock = previousStock + quantity;
    const oldStatus = item.status;
    const newStatus = calculateStockStatus(newStock, item.minStockLevel);

    const updatedItem: InventoryItem = {
      ...item,
      currentStock: newStock,
      status: newStatus,
      lastUpdated: readable,
      lastUpdatedAt: iso,
    };

    const historyRecord: StockMovementRecord = {
      id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ingredientId: item.id,
      ingredientName: item.name,
      movementType: "Stock In",
      quantityChanged: quantity,
      previousStock,
      newStock,
      unit: item.unit,
      reason: reason || "Restock",
      notes: notes?.trim() || undefined,
      date: readable,
      createdAt: iso,
    };

    const updatedIngredients = current.map((i) => (i.id === id ? updatedItem : i));
    const updatedHistory = [historyRecord, ...currentHistory];

    saveStoredInventory(updatedIngredients);
    saveStoredStockHistory(updatedHistory);

    set({
      ingredients: updatedIngredients,
      history: updatedHistory,
    });

    // Check notifications
    const triggerNotif = useNotificationStore.getState().triggerNotificationCheck;
    if (newStatus === "In Stock" && (oldStatus === "Low Stock" || oldStatus === "Out of Stock")) {
      triggerNotif({
        alertType: "Stock Restored",
        title: `Stock Restored: ${item.name}`,
        ingredientId: item.id,
        ingredientName: item.name,
        currentStock: newStock,
        unit: item.unit,
        minStockLevel: item.minStockLevel,
      });
    } else if (newStatus === "Low Stock" && oldStatus === "Out of Stock") {
      triggerNotif({
        alertType: "Low Stock",
        title: `Low Stock Alert: ${item.name}`,
        ingredientId: item.id,
        ingredientName: item.name,
        currentStock: newStock,
        unit: item.unit,
        minStockLevel: item.minStockLevel,
      });
    }

    return { success: true };
  },

  reduceStock: (id: string, quantity: number, reason: string, notes?: string) => {
    if (!checkCurrentUserPermission("inventory.adjust")) {
      return { success: false, error: "Permission denied: you cannot adjust inventory stock." };
    }
    if (quantity <= 0) {
      return { success: false, error: "Quantity to reduce must be greater than zero." };
    }

    const state = get();
    const current = state.loaded ? state.ingredients : getStoredInventory();
    const currentHistory = state.loaded ? state.history : getStoredStockHistory();

    const item = current.find((i) => i.id === id);
    if (!item) {
      return { success: false, error: "Ingredient not found." };
    }

    if (quantity > item.currentStock) {
      return {
        success: false,
        error: `Cannot reduce ${quantity} ${item.unit}. Current stock is only ${item.currentStock} ${item.unit}. Stock cannot be negative.`,
      };
    }

    const { iso, readable } = formatDateTime();
    const previousStock = item.currentStock;
    const newStock = previousStock - quantity;
    const oldStatus = item.status;
    const newStatus = calculateStockStatus(newStock, item.minStockLevel);

    const updatedItem: InventoryItem = {
      ...item,
      currentStock: newStock,
      status: newStatus,
      lastUpdated: readable,
      lastUpdatedAt: iso,
    };

    const historyRecord: StockMovementRecord = {
      id: `hist-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      ingredientId: item.id,
      ingredientName: item.name,
      movementType: "Stock Out",
      quantityChanged: quantity,
      previousStock,
      newStock,
      unit: item.unit,
      reason: reason || "Food Preparation",
      notes: notes?.trim() || undefined,
      date: readable,
      createdAt: iso,
    };

    const updatedIngredients = current.map((i) => (i.id === id ? updatedItem : i));
    const updatedHistory = [historyRecord, ...currentHistory];

    saveStoredInventory(updatedIngredients);
    saveStoredStockHistory(updatedHistory);

    set({
      ingredients: updatedIngredients,
      history: updatedHistory,
    });

    // Check notifications
    const triggerNotif = useNotificationStore.getState().triggerNotificationCheck;
    if (newStatus === "Out of Stock") {
      triggerNotif({
        alertType: "Out of Stock",
        title: `Out of Stock: ${item.name}`,
        ingredientId: item.id,
        ingredientName: item.name,
        currentStock: newStock,
        unit: item.unit,
        minStockLevel: item.minStockLevel,
      });
    } else if (newStatus === "Low Stock" && oldStatus === "In Stock") {
      triggerNotif({
        alertType: "Low Stock",
        title: `Low Stock Alert: ${item.name}`,
        ingredientId: item.id,
        ingredientName: item.name,
        currentStock: newStock,
        unit: item.unit,
        minStockLevel: item.minStockLevel,
      });
    }

    return { success: true };
  },
}));
