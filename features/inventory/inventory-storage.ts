import {
  calculateStockStatus,
  formatDateTime,
  type InventoryItem,
  type StockMovementRecord,
} from "./inventory.types";

const INVENTORY_STORAGE_KEY = "hotel-inventory-items";
const HISTORY_STORAGE_KEY = "hotel-inventory-history";

export function generateInitialSeedInventory(): InventoryItem[] {
  const { iso, readable } = formatDateTime();

  const seed: Array<Omit<InventoryItem, "status" | "lastUpdated" | "lastUpdatedAt">> = [
    {
      id: "inv-1",
      name: "Rice",
      category: "Grains",
      currentStock: 25,
      unit: "kg",
      minStockLevel: 10,
      notes: "Basmati / Ponni raw rice for meals",
    },
    {
      id: "inv-2",
      name: "Chicken",
      category: "Meat",
      currentStock: 3,
      unit: "kg",
      minStockLevel: 5,
      notes: "Fresh dressed chicken",
    },
    {
      id: "inv-3",
      name: "Cooking Oil",
      category: "Oil",
      currentStock: 0,
      unit: "L",
      minStockLevel: 5,
      notes: "Refined sunflower cooking oil",
    },
    {
      id: "inv-4",
      name: "Eggs",
      category: "Other",
      currentStock: 40,
      unit: "pcs",
      minStockLevel: 20,
      notes: "Farm fresh eggs for breakfast & rice",
    },
    {
      id: "inv-5",
      name: "Mutton",
      category: "Meat",
      currentStock: 2,
      unit: "kg",
      minStockLevel: 4,
      notes: "Tender cut mutton",
    },
    {
      id: "inv-6",
      name: "Onion",
      category: "Vegetables",
      currentStock: 18,
      unit: "kg",
      minStockLevel: 10,
      notes: "Small & medium onions",
    },
    {
      id: "inv-7",
      name: "Tomato",
      category: "Vegetables",
      currentStock: 12,
      unit: "kg",
      minStockLevel: 8,
      notes: "Country tomatoes",
    },
    {
      id: "inv-8",
      name: "Potato",
      category: "Vegetables",
      currentStock: 20,
      unit: "kg",
      minStockLevel: 10,
      notes: "Washed potatoes for masala",
    },
    {
      id: "inv-9",
      name: "Flour",
      category: "Grains",
      currentStock: 15,
      unit: "kg",
      minStockLevel: 5,
      notes: "Wheat flour for poori & chappati",
    },
    {
      id: "inv-10",
      name: "Sugar",
      category: "Other",
      currentStock: 8,
      unit: "kg",
      minStockLevel: 5,
      notes: "White granulated sugar for tea/coffee",
    },
    {
      id: "inv-11",
      name: "Tea Powder",
      category: "Other",
      currentStock: 4,
      unit: "kg",
      minStockLevel: 2,
      notes: "Strong dust tea blend",
    },
    {
      id: "inv-12",
      name: "Coffee Powder",
      category: "Other",
      currentStock: 3,
      unit: "kg",
      minStockLevel: 2,
      notes: "Filter coffee powder (80:20)",
    },
    {
      id: "inv-13",
      name: "Milk",
      category: "Dairy",
      currentStock: 10,
      unit: "L",
      minStockLevel: 5,
      notes: "Standardized fresh cow milk",
    },
    {
      id: "inv-14",
      name: "Salt",
      category: "Spices",
      currentStock: 5,
      unit: "packets",
      minStockLevel: 2,
      notes: "1kg iodized salt packets",
    },
  ];

  return seed.map((item) => ({
    ...item,
    status: calculateStockStatus(item.currentStock, item.minStockLevel),
    lastUpdated: readable,
    lastUpdatedAt: iso,
  }));
}

export function generateInitialSeedHistory(): StockMovementRecord[] {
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

  const t1 = getDate(24);
  const t2 = getDate(18);
  const t3 = getDate(6);
  const t4 = getDate(2);

  return [
    {
      id: "hist-1",
      ingredientId: "inv-3",
      ingredientName: "Cooking Oil",
      movementType: "Stock Out",
      quantityChanged: 5,
      previousStock: 5,
      newStock: 0,
      unit: "L",
      reason: "Food Preparation",
      notes: "Used for morning puri and lunch frying",
      date: t4.readable,
      createdAt: t4.iso,
    },
    {
      id: "hist-2",
      ingredientId: "inv-2",
      ingredientName: "Chicken",
      movementType: "Stock Out",
      quantityChanged: 4,
      previousStock: 7,
      newStock: 3,
      unit: "kg",
      reason: "Food Preparation",
      notes: "Prepared for chicken fried rice batch",
      date: t3.readable,
      createdAt: t3.iso,
    },
    {
      id: "hist-3",
      ingredientId: "inv-1",
      ingredientName: "Rice",
      movementType: "Stock In",
      quantityChanged: 10,
      previousStock: 15,
      newStock: 25,
      unit: "kg",
      reason: "Purchase",
      notes: "Purchased from wholesale market",
      date: t2.readable,
      createdAt: t2.iso,
    },
    {
      id: "hist-4",
      ingredientId: "inv-5",
      ingredientName: "Mutton",
      movementType: "Stock Out",
      quantityChanged: 3,
      previousStock: 5,
      newStock: 2,
      unit: "kg",
      reason: "Food Preparation",
      notes: "Daily special preparation",
      date: t1.readable,
      createdAt: t1.iso,
    },
  ];
}

export function getStoredInventory(): InventoryItem[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const saved = localStorage.getItem(INVENTORY_STORAGE_KEY);
    if (!saved) {
      const initial = generateInitialSeedInventory();
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const initial = generateInitialSeedInventory();
      localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    return parsed as InventoryItem[];
  } catch {
    return generateInitialSeedInventory();
  }
}

export function saveStoredInventory(items: InventoryItem[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(INVENTORY_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore quota errors
  }
}

export function getStoredStockHistory(): StockMovementRecord[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!saved) {
      const initial = generateInitialSeedHistory();
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    const parsed: unknown = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      const initial = generateInitialSeedHistory();
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    return parsed as StockMovementRecord[];
  } catch {
    return generateInitialSeedHistory();
  }
}

export function saveStoredStockHistory(history: StockMovementRecord[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // ignore quota errors
  }
}
