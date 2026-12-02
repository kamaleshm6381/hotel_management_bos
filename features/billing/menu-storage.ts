import {
  CHINESE_FASTFOOD_CATEGORY,
  CHINESE_FASTFOOD_SEED_ITEMS,
  initialMenu,
} from "./menu.data";
import { DEFAULT_FOOD_CATEGORIES, type FoodItem } from "./menu.types";

const MENU_STORAGE_KEY = "hotel-menu-items";
const CATEGORIES_STORAGE_KEY = "hotel-menu-categories";
const CHINESE_FASTFOOD_SEED_KEY = "hotel-menu-seed-chinese-fastfood-v1";

/**
 * Safely seeds the "Chinese / Fast Food" category and dishes once into existing
 * LocalStorage data without overwriting user edits, custom dishes, or future deletions.
 */
function ensureChineseFastFoodSeed(): void {
  if (typeof window === "undefined") return;

  try {
    if (localStorage.getItem(CHINESE_FASTFOOD_SEED_KEY) === "done") {
      return;
    }

    const savedCategoriesRaw = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    if (savedCategoriesRaw !== null) {
      const parsedCats: unknown = JSON.parse(savedCategoriesRaw);
      if (Array.isArray(parsedCats)) {
        const categories = parsedCats.filter(
          (cat): cat is string =>
            typeof cat === "string" && cat.trim().length > 0
        );
        const alreadyHasCategory = categories.some(
          (cat) => cat.toLowerCase() === CHINESE_FASTFOOD_CATEGORY.toLowerCase()
        );
        if (!alreadyHasCategory) {
          const otherIdx = categories.findIndex(
            (cat) => cat.toLowerCase() === "other items"
          );
          if (otherIdx >= 0) {
            categories.splice(otherIdx, 0, CHINESE_FASTFOOD_CATEGORY);
          } else {
            categories.push(CHINESE_FASTFOOD_CATEGORY);
          }
          localStorage.setItem(
            CATEGORIES_STORAGE_KEY,
            JSON.stringify(categories)
          );
        }
      }
    }

    const savedMenuRaw = localStorage.getItem(MENU_STORAGE_KEY);
    if (savedMenuRaw !== null) {
      const parsedMenu: unknown = JSON.parse(savedMenuRaw);
      if (Array.isArray(parsedMenu)) {
        const existingItems = parsedMenu as FoodItem[];
        const existingNames = new Set(
          existingItems.map((item) => String(item.name || "").trim().toLowerCase())
        );
        const usedIds = new Set(existingItems.map((item) => Number(item.id)));
        let maxId = existingItems.reduce(
          (acc, item) => Math.max(acc, Number(item.id) || 0),
          0
        );

        const additions: FoodItem[] = [];
        for (const seedItem of CHINESE_FASTFOOD_SEED_ITEMS) {
          if (existingNames.has(seedItem.name.toLowerCase())) {
            continue;
          }
          const assignedId = usedIds.has(seedItem.id) ? ++maxId : seedItem.id;
          usedIds.add(assignedId);
          existingNames.add(seedItem.name.toLowerCase());
          additions.push({ ...seedItem, id: assignedId });
        }

        if (additions.length > 0) {
          localStorage.setItem(
            MENU_STORAGE_KEY,
            JSON.stringify([...existingItems, ...additions])
          );
        }
      }
    }

    localStorage.setItem(CHINESE_FASTFOOD_SEED_KEY, "done");
  } catch {
    // Ignore storage errors so menu loading still succeeds
  }
}

export function getMenuItems(): FoodItem[] {
  if (typeof window === "undefined") {
    return initialMenu;
  }

  ensureChineseFastFoodSeed();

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

  localStorage.setItem(MENU_STORAGE_KEY, JSON.stringify(items));
}

export function getMenuCategories(): string[] {
  if (typeof window === "undefined") {
    return [...DEFAULT_FOOD_CATEGORIES];
  }

  ensureChineseFastFoodSeed();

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

  localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(categories));
}
