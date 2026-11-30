import { z } from "zod";

export const foodItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Food item name is required")
    .min(2, "Food item name must be at least 2 characters")
    .max(100, "Food item name cannot exceed 100 characters"),
  price: z.coerce
    .number({
      required_error: "Price is required",
      invalid_type_error: "Price must be a valid number",
    })
    .positive("Price must be greater than ₹0")
    .max(99999, "Price cannot exceed ₹99,999"),
  category: z
    .string()
    .trim()
    .min(1, "Please select or enter a category"),
  available: z.enum(["true", "false"]).default("true"),
});

export type FoodItemFormData = z.infer<typeof foodItemSchema>;

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Category name is required")
    .min(2, "Category name must be at least 2 characters")
    .max(50, "Category name cannot exceed 50 characters"),
});

export type CategoryFormData = z.infer<typeof categorySchema>;

