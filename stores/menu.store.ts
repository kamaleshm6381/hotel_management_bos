import { create } from "zustand";
import { toast } from "sonner";
import { checkCurrentUserPermission } from "@/features/permissions/permission-utils";

import {
  DEFAULT_FOOD_CATEGORIES,
  type FoodItem,
} from "@/features/billing/menu.types";

import { initialMenu } from "@/features/billing/menu.data";

import {
  getMenuItems,
  saveMenuItems,
  getMenuCategories,
  saveMenuCategories,
} from "@/features/billing/menu-storage";

type MenuStore = {
  menuItems: FoodItem[];
  categories: string[];
  menuLoaded: boolean;

  loadMenu: () => void;
  addMenuItem: (item: FoodItem) => void;
  updateMenuItem: (id: number, updates: Partial<FoodItem>) => void;
  deleteMenuItem: (id: number) => void;
  toggleAvailability: (id: number) => void;

  // Category management
  addCategory: (category: string) => { success: boolean; message?: string };
  deleteCategory: (category: string, deleteAssociatedItems?: boolean) => void;
  clearAllCategories: (deleteAssociatedItems?: boolean) => void;

  // Bulk removal
  removeAllItems: (category?: string) => void;
  resetMenuToDefault: () => void;
};

export const useMenuStore = create<MenuStore>((set, get) => ({
  menuItems: initialMenu,
  categories: [...DEFAULT_FOOD_CATEGORIES],
  menuLoaded: false,

  loadMenu: () => {
    if (typeof window === "undefined") return;

    const items = getMenuItems();
    const storedCategories = getMenuCategories();

    set({
      menuItems: items,
      categories: storedCategories,
      menuLoaded: true,
    });
  },


  addMenuItem: (item) => {
    if (!checkCurrentUserPermission("menu.create")) {
      toast.error("Permission denied: you cannot create menu items.");
      return;
    }
    const state = get();
    const menuItems = [...state.menuItems, item];

    // Ensure item's category is added to categories if not already present
    let categories = state.categories;
    if (item.category && !categories.some((c) => c.toLowerCase() === item.category.toLowerCase())) {
      categories = [...categories, item.category];
      saveMenuCategories(categories);
    }

    saveMenuItems(menuItems);
    set({ menuItems, categories });
  },

  updateMenuItem: (id, updates) => {
    if (!checkCurrentUserPermission("menu.edit")) {
      toast.error("Permission denied: you cannot edit menu items.");
      return;
    }
    const state = get();
    const menuItems = state.menuItems.map((item) =>
      item.id === id ? { ...item, ...updates } : item,
    );

    let categories = state.categories;
    if (
      updates.category &&
      !categories.some((c) => c.toLowerCase() === updates.category!.toLowerCase())
    ) {
      categories = [...categories, updates.category];
      saveMenuCategories(categories);
    }

    saveMenuItems(menuItems);
    set({ menuItems, categories });
  },

  deleteMenuItem: (id) => {
    if (!checkCurrentUserPermission("menu.delete")) {
      toast.error("Permission denied: you cannot delete menu items.");
      return;
    }
    const menuItems = get().menuItems.filter(
      (item) => item.id !== id,
    );

    saveMenuItems(menuItems);
    set({ menuItems });
  },

  toggleAvailability: (id) => {
    if (!checkCurrentUserPermission("menu.edit")) {
      toast.error("Permission denied: you cannot update menu availability.");
      return;
    }
    const menuItems = get().menuItems.map((item) =>
      item.id === id
        ? { ...item, available: !item.available }
        : item,
    );

    saveMenuItems(menuItems);
    set({ menuItems });
  },

  addCategory: (rawCategory) => {
    if (!checkCurrentUserPermission("menu.create")) {
      return { success: false, message: "Permission denied: you cannot create categories." };
    }
    const category = rawCategory.trim();

    if (!category) {
      return { success: false, message: "Category name cannot be empty." };
    }

    const currentCategories = get().categories;
    const exists = currentCategories.some(
      (c) => c.toLowerCase() === category.toLowerCase()
    );

    if (exists) {
      return { success: false, message: `Category "${category}" already exists.` };
    }

    const updatedCategories = [...currentCategories, category];
    saveMenuCategories(updatedCategories);
    set({ categories: updatedCategories });

    return { success: true };
  },

  deleteCategory: (categoryToDelete, deleteAssociatedItems = false) => {
    if (!checkCurrentUserPermission("menu.delete")) {
      toast.error("Permission denied: you cannot delete categories.");
      return;
    }
    const state = get();
    const updatedCategories = state.categories.filter(
      (c) => c.toLowerCase() !== categoryToDelete.toLowerCase()
    );

    let updatedMenuItems: FoodItem[];
    if (deleteAssociatedItems) {
      updatedMenuItems = state.menuItems.filter(
        (item) => item.category.toLowerCase() !== categoryToDelete.toLowerCase()
      );
    } else {
      const fallback = updatedCategories[0] || "Uncategorized";
      updatedMenuItems = state.menuItems.map((item) =>
        item.category.toLowerCase() === categoryToDelete.toLowerCase()
          ? { ...item, category: fallback }
          : item
      );
    }

    saveMenuCategories(updatedCategories);
    saveMenuItems(updatedMenuItems);
    set({ categories: updatedCategories, menuItems: updatedMenuItems });
  },

  clearAllCategories: (deleteAssociatedItems = false) => {
    const state = get();
    let updatedMenuItems: FoodItem[];
    if (deleteAssociatedItems) {
      updatedMenuItems = [];
    } else {
      updatedMenuItems = state.menuItems.map((item) => ({
        ...item,
        category: "Uncategorized",
      }));
    }

    saveMenuCategories([]);
    saveMenuItems(updatedMenuItems);
    set({ categories: [], menuItems: updatedMenuItems });
  },


  removeAllItems: (category) => {
    if (!checkCurrentUserPermission("menu.delete")) {
      toast.error("Permission denied: you cannot delete menu items.");
      return;
    }
    const state = get();
    let updatedMenuItems: FoodItem[];

    if (category && category !== "All") {
      updatedMenuItems = state.menuItems.filter(
        (item) => item.category.toLowerCase() !== category.toLowerCase()
      );
    } else {
      updatedMenuItems = [];
    }

    saveMenuItems(updatedMenuItems);
    set({ menuItems: updatedMenuItems });
  },

  resetMenuToDefault: () => {
    const defaultMenu = [...initialMenu];
    const defaultCategories = [...DEFAULT_FOOD_CATEGORIES];

    saveMenuItems(defaultMenu);
    saveMenuCategories(defaultCategories);
    set({ menuItems: defaultMenu, categories: defaultCategories });
  },
}));