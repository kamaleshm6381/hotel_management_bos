"use client";

import { useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";

import { useMenuStore } from "@/stores/menu.store";
import { Input } from "@/components/ui/input";

type FoodMenuProps = {
  onAddToBill: (
    item: {
      id: number;
      name: string;
      price: number;
      category: string;
    },
    event?: React.MouseEvent<HTMLButtonElement>
  ) => void;
};

export function FoodMenu({ onAddToBill }: FoodMenuProps) {
  const { menuItems, categories: storeCategories, loadMenu, menuLoaded } = useMenuStore();

  const [animatingCardId, setAnimatingCardId] = useState<number | null>(null);

  const handleItemClick = (
    item: { id: number; name: string; price: number; category: string },
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    setAnimatingCardId(item.id);
    setTimeout(() => {
      setAnimatingCardId((prev) => (prev === item.id ? null : prev));
    }, 500);

    onAddToBill(item, e);
  };

  useEffect(() => {
    if (!menuLoaded) {
      loadMenu();
    }
  }, [loadMenu, menuLoaded]);

  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  const categories = useMemo(() => ["All", ...storeCategories], [storeCategories]);

  // Filter food items by search, category, and availability
  const filteredItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return menuItems.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" ||
        item.category === selectedCategory;

      const matchesSearch = item.name
        .toLowerCase()
        .includes(normalizedSearch);

      return item.available && matchesCategory && matchesSearch;
    });
  }, [menuItems, selectedCategory, searchTerm]);

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCategory("All");
  };

  return (
    <div className="flex min-h-0 flex-col gap-4">
      {/* Search bar */}
      <div className="relative shrink-0">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

        <Input
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Search food items..."
          aria-label="Search food items"
          className="h-11 border-gray-200 bg-white pl-10 pr-10 focus-visible:border-[#FF7A00] focus-visible:ring-[#FF7A00]"
        />

        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Category tabs */}
      <div className="flex shrink-0 flex-wrap gap-2">
        {categories.map((category) => {
          const isActive = selectedCategory === category;

          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              aria-pressed={isActive}
              className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                isActive
                  ? "border-[#FF7A00] bg-gradient-to-r from-[#FF7A00] to-[#EA580C] text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-700 hover:border-orange-200 hover:bg-orange-50/50 hover:text-[#FF7A00] dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:border-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-white"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Results count */}
      <div className="flex shrink-0 items-center justify-between">
        <p className="text-xs font-medium text-slate-500 dark:text-zinc-400">
          {filteredItems.length} food item
          {filteredItems.length !== 1 ? "s" : ""} found
        </p>

        {(searchTerm || selectedCategory !== "All") && (
          <button
            type="button"
            onClick={clearFilters}
            className="text-xs font-semibold text-[#FF7A00] hover:text-[#E66E00]"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Scrollable food cards */}
      <div
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain rounded-xl pr-2 pb-2"
        role="region"
        aria-label="Available food items"
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filteredItems.map((item) => {
            const isJustAdded = animatingCardId === item.id;

            return (
              <button
                key={item.id}
                type="button"
                onClick={(e) =>
                  handleItemClick(
                    {
                      id: item.id,
                      name: item.name,
                      price: item.price,
                      category: item.category,
                    },
                    e
                  )
                }
                className={`group relative min-w-0 rounded-xl border p-3.5 text-left transition-all duration-150 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF7A00] ${
                  isJustAdded
                    ? "border-[#FF7A00] bg-orange-50/80 shadow-md ring-2 ring-[#FF7A00]/40 dark:bg-orange-950/30 dark:border-orange-500"
                    : "border-slate-200/80 bg-white hover:border-[#FF7A00] hover:shadow-xs dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-orange-500/60"
                }`}
              >
                {isJustAdded && (
                  <span className="absolute right-2 top-2 inline-flex items-center gap-0.5 rounded-full bg-[#FF7A00] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs animate-in fade-in zoom-in-75 duration-150">
                    +1 Added
                  </span>
                )}

                <p className="break-words font-bold text-slate-900 dark:text-white pr-6 text-sm">
                  {item.name}
                </p>

                <p className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
                  ₹{item.price.toFixed(2)}
                </p>

                <p className="mt-1 break-words text-xs font-medium text-slate-500 dark:text-zinc-400">
                  {item.category}
                </p>
              </button>
            );
          })}

          {/* Empty state */}
          {filteredItems.length === 0 && (
            <div className="col-span-full rounded-xl border border-dashed border-orange-200 bg-white p-8 text-center">
              <Search className="mx-auto h-8 w-8 text-gray-300" />

              <p className="mt-3 font-medium text-gray-700">
                No food items found
              </p>

              <p className="mt-1 text-sm text-gray-500">
                Try another food name or select a different category.
              </p>

              {(searchTerm || selectedCategory !== "All") && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-3 text-sm font-semibold text-[#FF7A00] hover:text-[#E66E00]"
                >
                  Clear search and filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
