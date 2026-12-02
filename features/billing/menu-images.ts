import {
  ALLOWED_FOOD_IMAGE_MIME_TYPES,
  MAX_FOOD_IMAGE_FILE_BYTES,
} from "@/lib/validations/menu.schema";
import type { FoodItem } from "@/features/billing/menu.types";

const DEFAULT_FOOD_IMAGE_BY_KEY: Record<string, string> = {
  "1:idli": "/images/menu/idli.jpg",
  "2:plain dosa": "/images/menu/plain-dosa.jpg",
  "3:pongal": "/images/menu/pongal.jpg",
  "4:meals": "/images/menu/meals.jpg",
  "5:parotta": "/images/menu/parotta.jpg",
  "6:vada": "/images/menu/vada.jpg",
  "7:tea": "/images/menu/tea.jpg",
  "8:coffee": "/images/menu/coffee.jpg",
  "9:veg fried rice": "/images/menu/veg-fried-rice.jpg",
  "10:chicken fried rice": "/images/menu/chicken-fried-rice.jpg",
  "11:chicken noodles": "/images/menu/chicken-noodles.jpg",
  "12:gobi manchurian": "/images/menu/gobi-manchurian.jpg",
};

/**
 * Resolves an item's effective image URL while preserving:
 * - explicit image removal (`imageUrl === ""`) -> undefined (fallback placeholder)
 * - custom items saved in LocalStorage without `imageUrl` -> undefined (fallback placeholder)
 * - legacy pre-image default items (id+name match, `imageUrl === undefined`) -> matched local photo
 */
export function resolveFoodImageUrl(
  item: Pick<FoodItem, "id" | "name" | "imageUrl">
): string | undefined {
  if (item.imageUrl === "") return undefined;
  if (typeof item.imageUrl === "string" && item.imageUrl.trim().length > 0) {
    return item.imageUrl.trim();
  }

  const key = `${item.id}:${item.name.trim().toLowerCase()}`;
  return DEFAULT_FOOD_IMAGE_BY_KEY[key];
}

/**
 * Validates file type/size and produces a compact LocalStorage-friendly data URL
 * (resizing images larger than 640px wide/tall onto canvas when possible).
 */
export async function processUploadedFoodImage(file: File): Promise<string> {
  const mime = file.type.toLowerCase();
  if (
    !ALLOWED_FOOD_IMAGE_MIME_TYPES.includes(
      mime as (typeof ALLOWED_FOOD_IMAGE_MIME_TYPES)[number]
    )
  ) {
    throw new Error("Please select a PNG, JPG, or WEBP image file.");
  }

  if (file.size > MAX_FOOD_IMAGE_FILE_BYTES) {
    throw new Error("Image file size must be 2 MB or smaller.");
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });

  if (typeof window === "undefined" || typeof Image === "undefined") {
    return rawDataUrl;
  }

  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 640;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height, 1));
      const targetWidth = Math.max(1, Math.round(img.width * scale));
      const targetHeight = Math.max(1, Math.round(img.height * scale));

      // Keep crisp small uploads directly when already compact
      if (scale === 1 && file.size <= 160 * 1024) {
        resolve(rawDataUrl);
        return;
      }

      try {
        const canvas = document.createElement("canvas");
        canvas.width = targetWidth;
        canvas.height = targetHeight;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(rawDataUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
        const outputMime =
          mime === "image/png" ? "image/png" : "image/jpeg";
        const compressed = canvas.toDataURL(outputMime, 0.84);
        resolve(compressed.length < rawDataUrl.length ? compressed : rawDataUrl);
      } catch {
        resolve(rawDataUrl);
      }
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}
