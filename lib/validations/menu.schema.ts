import { z } from "zod";

export const MAX_FOOD_IMAGE_FILE_BYTES = 2 * 1024 * 1024;
export const ALLOWED_FOOD_IMAGE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
] as const;

export function isValidFoodImageUrl(value?: string): boolean {
  if (!value || value.trim() === "") return true;
  const trimmed = value.trim();
  if (trimmed.startsWith("/")) {
    return !trimmed.startsWith("//");
  }
  if (
    /^data:image\/(png|jpe?g|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(trimmed)
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export const foodItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Food item name is required")
    .min(2, "Food item name must be at least 2 characters")
    .max(100, "Food item name cannot exceed 100 characters"),
  price: z.coerce
    .number({
      error: (issue) =>
        issue.input === undefined
          ? "Price is required"
          : "Price must be a valid number",
    })
    .positive("Price must be greater than ₹0")
    .max(99999, "Price cannot exceed ₹99,999"),
  category: z
    .string()
    .trim()
    .min(1, "Please select or enter a category"),
  available: z.enum(["true", "false"]).default("true"),
  imageUrl: z
    .string()
    .trim()
    .max(2_500_000, "Uploaded image data is too large")
    .optional()
    .refine(
      (val) => isValidFoodImageUrl(val),
      "Enter a valid image URL (http/https) or upload a PNG/JPG/WEBP image"
    ),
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
