import { initialMenu } from "./menu.data";
import { DEFAULT_FOOD_CATEGORIES, type FoodItem } from "./menu.types";

const MENU_STORAGE_KEY = "hotel-menu-items";
const CATEGORIES_STORAGE_KEY = "hotel-menu-categories";

export function getMenuItems(): FoodItem[] {
  if (typeof window === "undefined") {
    return initialMenu;
  }

  try {
    const savedMenu = localStorage.getItem(MENU_STORAGE_KEY);

    if (!savedMenu) {
      return initialMenu;
    }

    const parsedMenu: unknown = JSON.parse(savedMenu);

    if (!Array.isArray(parsedMenu)) {
      return initialMenu;
    }

    return parsedMenu as FoodItem[];
  } catch {
    return initialMenu;
  }
}

export function saveMenuItems(items: FoodItem[]): void {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(
    MENU_STORAGE_KEY,
    JSON.stringify(items)
  );
}

export function getMenuCategories(): string[] {
  if (typeof window === "undefined") {
    return [...DEFAULT_FOOD_CATEGORIES];
  }

  try {
    const saved = localStorage.getItem(CATEGORIES_STORAGE_KEY);

    if (saved === null) {
      return [...DEFAULT_FOOD_CATEGORIES];
    }

    const parsed = JSON.parse(saved);

    if (!Array.isArray(parsed)) {
      return [...DEFAULT_FOOD_CATEGORIES];
    }

    return parsed.filter(
      (cat): cat is string => typeof cat === "string" && cat.trim().length > 0
    );
  } catch {
    return [];
  }
}

export function saveMenuCategories(categories: string[]): void {
  if (typeof window === "undefined") {
    return;
  }

  localStorage.setItem(
    CATEGORIES_STORAGE_KEY,
    JSON.stringify(categories)
  );
}

