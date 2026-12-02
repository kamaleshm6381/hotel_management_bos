"use client";

import type React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Search, UtensilsCrossed, X } from "lucide-react";

import { useMenuStore } from "@/stores/menu.store";
import { Input } from "@/components/ui/input";
import { PosFoodCard } from "@/components/billing/pos-food-card";
import { ShortcutHint } from "@/components/billing/pos-shortcuts-help";
import { cn } from "@/lib/utils";

type FoodMenuProps = {
  cartQuantities?: Record<number, number>;
  searchInputRef?: React.RefObject<HTMLInputElement | null>;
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

export function FoodMenu({
  cartQuantities = {},
  searchInputRef,
  onAddToBill,
}: FoodMenuProps) {
  const { menuItems, categories: storeCategories, loadMenu, menuLoaded } =
    useMenuStore();

  const fallbackSearchRef = useRef<HTMLInputElement>(null);
  const inputRef = searchInputRef ?? fallbackSearchRef;

  const [animatingCardId, setAnimatingCardId] = useState<number | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    if (!menuLoaded) {
      loadMenu();
    }
  }, [loadMenu, menuLoaded]);

  const handleItemClick = (
    item: { id: number; name: string; price: number; category: string },
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    setAnimatingCardId(item.id);
    setTimeout(() => {
      setAnimatingCardId((prev) => (prev === item.id ? null : prev));
    }, 450);

    onAddToBill(item, e);
  };

  const categories = useMemo(
    () => ["All", ...storeCategories],
    [storeCategories]
  );

  // Filter food items by search & category, surfacing available dishes first
  const filteredItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return menuItems
      .filter((item) => {
        const matchesCategory =
          selectedCategory === "All" || item.category === selectedCategory;

        const matchesSearch = item.name
          .toLowerCase()
          .includes(normalizedSearch);

        return matchesCategory && matchesSearch;
      })
      .sort((a, b) => Number(b.available) - Number(a.available));
  }, [menuItems, selectedCategory, searchTerm]);

  const availableCount = useMemo(
    () => filteredItems.filter((item) => item.available).length,
    [filteredItems]
  );

  const clearFilters = () => {
    setSearchTerm("");
    setSelectedCategory("All");
  };

  const hasFilters = searchTerm.trim() !== "" || selectedCategory !== "All";

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-3 overflow-hidden">
      {/* Search Bar */}
      <div className="group relative shrink-0">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-150 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />

        <Input
          id="pos-food-search"
          ref={inputRef}
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              if (searchTerm !== "") {
                setSearchTerm("");
              } else {
                event.currentTarget.blur();
              }
            }
          }}
          placeholder="Search dishes by name..."
          aria-label="Search food items (press / to focus)"
          className="h-10 rounded-xl border-slate-200 bg-white pl-10 pr-12 text-sm shadow-2xs transition-all duration-150 focus-visible:border-[#A11D20] focus-visible:ring-3 focus-visible:ring-[#A11D20]/15 dark:border-[#343A40] dark:bg-[#141619]"
        />

        {searchTerm ? (
          <button
            type="button"
            onClick={() => {
              setSearchTerm("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            title="Clear search (Esc)"
            className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:hover:bg-[#252A30] dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : (
          <ShortcutHint
            keys={["/"]}
            variant="subtle"
            className="absolute right-3 top-1/2 hidden -translate-y-1/2 sm:inline-flex"
          />
        )}
      </div>

      {/* Category Filter Pills (scrollable on compact mobile widths) */}
      <div
        className="erp-scroll flex shrink-0 items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0"
        role="group"
        aria-label="Filter dishes by category"
      >
        {categories.map((category) => {
          const isActive = selectedCategory === category;

          return (
            <button
              key={category}
              type="button"
              onClick={() => setSelectedCategory(category)}
              aria-pressed={isActive}
              className={cn(
                "h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition-all duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-1 motion-reduce:transform-none motion-reduce:transition-none",
                isActive
                  ? "border-[#A11D20] bg-[#A11D20] text-white shadow-xs dark:border-[#B91C1C] dark:bg-[#B91C1C]"
                  : "border-slate-200 bg-slate-50/80 text-slate-700 hover:border-slate-300 hover:bg-slate-100 hover:text-slate-900 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-[#252A30] dark:hover:text-white"
              )}
            >
              {category}
            </button>
          );
        })}
      </div>

      {/* Results Header */}
      <div className="flex shrink-0 items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Showing{" "}
          <span className="font-semibold text-slate-800 dark:text-slate-200 financial-value">
            {availableCount}
          </span>{" "}
          available {availableCount === 1 ? "dish" : "dishes"}
          {filteredItems.length > availableCount && (
            <span className="text-slate-400 dark:text-slate-500 financial-value">
              {" "}
              ({filteredItems.length - availableCount} unavailable)
            </span>
          )}
        </p>

        {hasFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="cursor-pointer rounded text-xs font-semibold text-[#A11D20] transition-colors hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:text-red-400"
          >
            Clear filters
          </button>
        )}
      </div>

      {/* Scrollable Responsive Food Cards Grid (Independent Scroll Area) */}
      <div
        id="food-menu-scroll-container"
        className="erp-scroll min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain pr-1.5 pb-2 max-h-[56dvh] lg:max-h-none"
        role="region"
        aria-label="Food menu catalog"
      >
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filteredItems.map((item) => (
            <PosFoodCard
              key={item.id}
              item={item}
              inCartQty={cartQuantities[item.id] || 0}
              isJustAdded={animatingCardId === item.id}
              onAdd={handleItemClick}
            />
          ))}

          {filteredItems.length === 0 && (
            <div className="col-span-full flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-10 text-center dark:border-[#343A40] dark:bg-[#191C20]">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-400 dark:border-[#343A40] dark:bg-[#1E2226] dark:text-slate-500">
                <UtensilsCrossed className="h-5 w-5" />
              </div>
              <p className="mt-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
                No food items found
              </p>
              <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                {searchTerm.trim()
                  ? `No dishes matched "${searchTerm.trim()}"${
                      selectedCategory !== "All"
                        ? ` in ${selectedCategory}`
                        : ""
                    }.`
                  : `No dishes found in ${selectedCategory}.`}
              </p>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="mt-3 cursor-pointer rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#A11D20] transition-colors hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:border-red-900/50 dark:bg-[#1E2226] dark:text-red-400 dark:hover:bg-red-950/35"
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
