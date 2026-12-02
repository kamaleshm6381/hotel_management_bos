
"use client";

import { useMemo, useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { MenuSearch } from "@/components/billing/menu-search";
import { CategoryFilter } from "@/components/billing/category-filter";
import { foodItems } from "@/features/billing/billing.data";
export type FoodItem = {
  id: number;
  name: string;
  price: number;
  category: string;
};

type FoodMenuProps = {
  onAddToBill: (item: FoodItem) => void;
};

export function FoodMenu({ onAddToBill }: FoodMenuProps) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");

  const filteredItems = useMemo(() => {
    return foodItems.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(search.toLowerCase().trim());

      const matchesCategory =
        selectedCategory === "All" ||
        item.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [search, selectedCategory]);

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      {/* Search */}
      <MenuSearch value={search} onChange={setSearch} />

      {/* Category Filter */}
      <CategoryFilter
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
      />

      {/* Menu Table */}
      <div className="data-table-container min-h-0 flex-1 overflow-auto">
        <Table className="data-table">
          <TableHeader className="sticky top-0 z-10">
            <TableRow>
              <TableHead className="text-white">
                Food Item
              </TableHead>
              <TableHead className="text-white">
                Category
              </TableHead>
              <TableHead className="text-right text-white">
                Price
              </TableHead>
              <TableHead className="text-right text-white">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {filteredItems.length > 0 ? (
              filteredItems.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-semibold text-slate-900 dark:text-white">
                    {item.name}
                  </TableCell>

                  <TableCell className="font-medium text-slate-600 dark:text-slate-300">
                    {item.category}
                  </TableCell>

                  <TableCell className="text-right font-bold text-slate-900 dark:text-white financial-value">
                    ₹{item.price.toFixed(2)}
                  </TableCell>

                  <TableCell className="text-right">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => onAddToBill(item)}
                      className="gap-1"
                    >
                      <Plus size={15} />
                      Add
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={4}
                  className="h-24 text-center text-slate-500 dark:text-slate-400"
                >
                  No food items found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <p className="text-xs text-gray-500">
        Showing {filteredItems.length} menu items
      </p>
    </div>
  );
}