
export const DEFAULT_FOOD_CATEGORIES = [
  "Tiffin",
  "Meals",
  "Snacks",
  "Chinese / Fast Food",
  "Beverages",
  "Other Items",
] as const;

export const FOOD_CATEGORIES = DEFAULT_FOOD_CATEGORIES;

export type DefaultFoodCategory = (typeof DEFAULT_FOOD_CATEGORIES)[number];
export type FoodCategory = string;

export type FoodItem = {
  id: number;
  name: string;
  price: number;
  category: FoodCategory;
  available: boolean;
  imageUrl?: string;
};


