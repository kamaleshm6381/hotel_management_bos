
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
                ? "bg-[#FF7A00] text-white hover:bg-[#E66E00]"
                : "border-[#FFEDD5] bg-white text-[#9A3412] hover:bg-[#FFF7ED]"
            }
          >
            {category}
          </Button>
        );
      })}
    </div>
  );
}