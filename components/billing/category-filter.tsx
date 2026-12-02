
"use client";

import { Button } from "@/components/ui/button";
import { useMenuStore } from "@/stores/menu.store";

type CategoryFilterProps = {
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  categories?: string[];
};

export function CategoryFilter({
  selectedCategory,
  onCategoryChange,
  categories: customCategories,
}: CategoryFilterProps) {
  const storeCategories = useMenuStore((state) => state.categories);
  const categoriesList = customCategories ?? ["All", ...storeCategories];

  return (
    <div className="flex flex-wrap gap-2">
      {categoriesList.map((category) => {
        const isActive = selectedCategory === category;

        return (
          <Button
            key={category}
            type="button"
            variant={isActive ? "default" : "outline"}
            onClick={() => onCategoryChange(category)}
            className={
              isActive
                ? "bg-[#991B1B] text-white hover:bg-[#7A1216] dark:bg-[#B91C1C]"
                : "border-slate-200 bg-white text-slate-700 hover:border-red-200 hover:bg-red-50/70 hover:text-[#991B1B] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-200"
            }
          >
            {category}
          </Button>
        );
      })}
    </div>
  );
}