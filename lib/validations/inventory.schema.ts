import { z } from "zod";

export const INVENTORY_CATEGORY_OPTIONS = [
  "Grains",
  "Vegetables",
  "Meat",
  "Dairy",
  "Spices",
  "Oil",
  "Other",
] as const;

export const INVENTORY_UNIT_OPTIONS = [
  "kg",
  "g",
  "L",
  "ml",
  "pcs",
  "packets",
  "bags",
] as const;

export const ingredientSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Raw material name is required")
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name cannot exceed 100 characters"),
  category: z.enum(INVENTORY_CATEGORY_OPTIONS, {
    errorMap: () => ({ message: "Please select a valid inventory category" }),
  }),
  unit: z.enum(INVENTORY_UNIT_OPTIONS, {
    errorMap: () => ({ message: "Please select a valid unit of measurement" }),
  }),
  initialStock: z.coerce
    .number({
      invalid_type_error: "Initial stock must be a number",
    })
    .min(0, "Initial stock cannot be negative")
    .max(100000, "Initial stock cannot exceed 100,000"),
  minStockLevel: z.coerce
    .number({
      invalid_type_error: "Minimum alert level must be a number",
    })
    .min(0, "Minimum level cannot be negative")
    .max(50000, "Minimum alert level cannot exceed 50,000"),
  notes: z
    .string()
    .max(300, "Notes cannot exceed 300 characters")
    .optional()
    .or(z.literal("")),
});

export type IngredientFormData = z.infer<typeof ingredientSchema>;

export const stockAdjustmentSchema = z.object({
  quantity: z.coerce
    .number({
      invalid_type_error: "Quantity must be a valid number",
    })
    .gt(0, "Quantity must be greater than zero")
    .max(50000, "Quantity cannot exceed 50,000"),
  reason: z
    .string()
    .trim()
    .min(1, "Please select an adjustment reason"),
  notes: z
    .string()
    .max(300, "Notes cannot exceed 300 characters")
    .optional()
    .or(z.literal("")),
});

export type StockAdjustmentFormData = z.infer<typeof stockAdjustmentSchema>;

