import type { FoodItem } from "./menu.types";

export const CHINESE_FASTFOOD_CATEGORY = "Chinese / Fast Food";

export const CHINESE_FASTFOOD_SEED_ITEMS: FoodItem[] = [
  {
    id: 9,
    name: "Veg Fried Rice",
    price: 90,
    category: CHINESE_FASTFOOD_CATEGORY,
    available: true,
    imageUrl: "/images/menu/veg-fried-rice.jpg",
  },
  {
    id: 10,
    name: "Chicken Fried Rice",
    price: 130,
    category: CHINESE_FASTFOOD_CATEGORY,
    available: true,
    imageUrl: "/images/menu/chicken-fried-rice.jpg",
  },
  {
    id: 11,
    name: "Chicken Noodles",
    price: 130,
    category: CHINESE_FASTFOOD_CATEGORY,
    available: true,
    imageUrl: "/images/menu/chicken-noodles.jpg",
  },
  {
    id: 12,
    name: "Gobi Manchurian",
    price: 110,
    category: CHINESE_FASTFOOD_CATEGORY,
    available: true,
    imageUrl: "/images/menu/gobi-manchurian.jpg",
  },
];

export const initialMenu: FoodItem[] = [
  {
    id: 1,
    name: "Idli",
    price: 30,
    category: "Tiffin",
    available: true,
    imageUrl: "/images/menu/idli.jpg",
  },
  {
    id: 2,
    name: "Plain Dosa",
    price: 50,
    category: "Tiffin",
    available: true,
    imageUrl: "/images/menu/plain-dosa.jpg",
  },
  {
    id: 3,
    name: "Pongal",
    price: 40,
    category: "Tiffin",
    available: true,
    imageUrl: "/images/menu/pongal.jpg",
  },
  {
    id: 4,
    name: "Meals",
    price: 100,
    category: "Meals",
    available: true,
    imageUrl: "/images/menu/meals.jpg",
  },
  {
    id: 5,
    name: "Parotta",
    price: 20,
    category: "Tiffin",
    available: true,
    imageUrl: "/images/menu/parotta.jpg",
  },
  {
    id: 6,
    name: "Vada",
    price: 15,
    category: "Snacks",
    available: true,
    imageUrl: "/images/menu/vada.jpg",
  },
  {
    id: 7,
    name: "Tea",
    price: 12,
    category: "Beverages",
    available: true,
    imageUrl: "/images/menu/tea.jpg",
  },
  {
    id: 8,
    name: "Coffee",
    price: 20,
    category: "Beverages",
    available: true,
    imageUrl: "/images/menu/coffee.jpg",
  },
  ...CHINESE_FASTFOOD_SEED_ITEMS,
];
