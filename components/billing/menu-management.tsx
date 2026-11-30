"use client";

import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  ArrowUpDown,
  Search,
  X,
  Tags,
  RotateCcw,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
} from "lucide-react";

import { useMenuStore } from "@/stores/menu.store";
import type { FoodCategory, FoodItem } from "@/features/billing/menu.types";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { zodResolver } from "@/lib/zod-resolver";
import {
  foodItemSchema,
  categorySchema,
  type FoodItemFormData,
} from "@/lib/validations/menu.schema";

type MenuFormValues = FoodItemFormData;

type SortField = "name" | "category" | "price" | "available";
type CategoryFilter = "All" | string;
type AvailabilityFilter = "All" | "Available" | "Unavailable";
type PendingAction = "add" | "edit" | "delete" | null;

const defaultFormValues: MenuFormValues = {
  name: "",
  price: 0,
  category: "",
  available: "true",
};

export function MenuManagement() {
  const {
    menuItems,
    categories,
    loadMenu,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    toggleAvailability,
    addCategory,
    deleteCategory,
    clearAllCategories,
    removeAllItems,
    resetMenuToDefault,
  } = useMenuStore();

  // Add / Edit Food Item Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);

  // Single Item Add/Edit/Delete Confirmation
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<FoodItem | null>(null);
  const [pendingFormValues, setPendingFormValues] = useState<MenuFormValues | null>(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");
  const [availabilityFilter, setAvailabilityFilter] = useState<AvailabilityFilter>("All");

  // Sorting
  const [sortField, setSortField] = useState<SortField>("name");
  const [sortAscending, setSortAscending] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Category Management Modal State
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryError, setCategoryError] = useState("");

  // Inline Category Creator (inside food item form)
  const [isInlineCategoryActive, setIsInlineCategoryActive] = useState(false);
  const [inlineCategoryInput, setInlineCategoryInput] = useState("");

  // Delete Single Category Confirmation Modal State
  const [categoryToDelete, setCategoryToDelete] = useState<string | null>(null);
  const [deleteCategoryWithItems, setDeleteCategoryWithItems] = useState(false);

  // Clear All Categories Modal State
  const [clearAllCategoriesModalOpen, setClearAllCategoriesModalOpen] = useState(false);
  const [deleteItemsOnClearCategories, setDeleteItemsOnClearCategories] = useState(false);

  // Bulk Remove All Items Modal State
  const [removeAllModalOpen, setRemoveAllModalOpen] = useState(false);
  const [removeAllTarget, setRemoveAllTarget] = useState<"all" | string>("all");

  // Reset Menu to Default Modal State
  const [resetMenuModalOpen, setResetMenuModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<MenuFormValues>({
    resolver: zodResolver(foodItemSchema),
    defaultValues: defaultFormValues,
    mode: "onTouched",
  });

  const selectedCategory = watch("category");
  const selectedAvailability = watch("available");

  useEffect(() => {
    try {
      loadMenu();
    } catch {
      toast.error("Failed to load food items!", {
        description: "Unable to load your menu. Please try again.",
      });
    }
  }, [loadMenu]);

  // If active filter was a deleted category, reset to "All"
  useEffect(() => {
    if (categoryFilter !== "All" && !categories.includes(categoryFilter)) {
      setCategoryFilter("All");
    }
  }, [categories, categoryFilter]);

  // Counts of food items per category
  const categoryItemCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const cat of categories) {
      counts[cat] = 0;
    }
    for (const item of menuItems) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, [categories, menuItems]);

  const sortedItems = useMemo(() => {
    return [...menuItems].sort((a, b) => {
      let result = 0;

      switch (sortField) {
        case "name":
          result = a.name.localeCompare(b.name);
          break;
        case "category":
          result = a.category.localeCompare(b.category);
          break;
        case "price":
          result = a.price - b.price;
          break;
        case "available":
          result = Number(a.available) - Number(b.available);
          break;
      }

      return sortAscending ? result : -result;
    });
  }, [menuItems, sortField, sortAscending]);

  const filteredItems = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();

    return sortedItems.filter((item) => {
      const matchesSearch = item.name
        .toLowerCase()
        .includes(normalizedSearch);

      const matchesCategory =
        categoryFilter === "All" ||
        item.category.toLowerCase() === categoryFilter.toLowerCase();

      const matchesAvailability =
        availabilityFilter === "All" ||
        (availabilityFilter === "Available" && item.available) ||
        (availabilityFilter === "Unavailable" && !item.available);

      return (
        matchesSearch &&
        matchesCategory &&
        matchesAvailability
      );
    });
  }, [
    sortedItems,
    searchTerm,
    categoryFilter,
    availabilityFilter,
  ]);

  // Reset to first page whenever search, filters, sorting or pageSize changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, availabilityFilter, sortField, sortAscending, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));

  // Automatically adjust if currentPage is out of bounds
  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [totalPages, currentPage]);

  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, filteredItems.length);
  const paginatedItems = useMemo(() => {
    return filteredItems.slice(startIndex, endIndex);
  }, [filteredItems, startIndex, endIndex]);

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      if (currentPage <= 4) {
        pages.push(1, 2, 3, 4, 5, "...", totalPages);
      } else if (currentPage >= totalPages - 3) {
        pages.push(1, "...", totalPages - 4, totalPages - 3, totalPages - 2, totalPages - 1, totalPages);
      } else {
        pages.push(1, "...", currentPage - 1, currentPage, currentPage + 1, "...", totalPages);
      }
    }
    return pages;
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAscending((previous) => !previous);
    } else {
      setSortField(field);
      setSortAscending(true);
    }
  };

  const openAddDialog = () => {
    setEditingItem(null);
    const initialCategory = categories[0] || "";

    if (categories.length === 0) {
      setIsInlineCategoryActive(true);
      setInlineCategoryInput("");
    } else {
      setIsInlineCategoryActive(false);
      setInlineCategoryInput("");
    }

    reset({
      ...defaultFormValues,
      category: initialCategory,
    });
    setDialogOpen(true);
  };

  const openEditDialog = (item: FoodItem) => {
    setEditingItem(item);
    setIsInlineCategoryActive(false);
    setInlineCategoryInput("");

    reset({
      name: item.name,
      price: item.price,
      category: item.category,
      available: item.available ? "true" : "false",
    });

    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingItem(null);
    setIsInlineCategoryActive(false);
    setInlineCategoryInput("");
    reset(defaultFormValues);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingItem(null);
      setIsInlineCategoryActive(false);
      setInlineCategoryInput("");
      reset(defaultFormValues);
    }
  };

  const onSubmit = (values: MenuFormValues) => {
    const name = values.name.trim();
    const price = Number(values.price);
    let category = values.category?.trim() || "";

    // If user typed inline category, use that
    if (isInlineCategoryActive && inlineCategoryInput.trim()) {
      category = inlineCategoryInput.trim();
    }

    if (!name || !Number.isFinite(price) || price <= 0) {
      toast.error("Please check the food item details.", {
        description: "Enter a food name and a price greater than zero.",
      });
      return;
    }

    if (!category) {
      toast.error("Category is required", {
        description: "Please specify or enter a category name for this dish.",
      });
      return;
    }

    setPendingFormValues({
      ...values,
      name,
      price,
      category,
    });

    setPendingDeleteItem(null);
    setPendingAction(editingItem ? "edit" : "add");
    setConfirmOpen(true);
  };

  const onInvalid = (formErrors: any) => {
    const firstKey = Object.keys(formErrors)[0];
    const message = formErrors[firstKey]?.message || "Please fill in all mandatory fields marked with *";
    toast.error(message);
  };

  const handleDelete = (item: FoodItem) => {
    setPendingDeleteItem(item);
    setPendingFormValues(null);
    setPendingAction("delete");
    setConfirmOpen(true);
  };

  const clearConfirmation = () => {
    setConfirmOpen(false);
    setPendingAction(null);
    setPendingDeleteItem(null);
    setPendingFormValues(null);
  };

  const handleConfirmAction = () => {
    try {
      if (pendingAction === "delete" && pendingDeleteItem) {
        const itemName = pendingDeleteItem.name;
        deleteMenuItem(pendingDeleteItem.id);

        toast.success("Food item deleted successfully!", {
          description: `"${itemName}" has been removed from your menu.`,
        });

        clearConfirmation();
        return;
      }

      if (pendingAction === "add" && pendingFormValues) {
        const values = pendingFormValues;

        addMenuItem({
          id: Date.now(),
          name: values.name,
          price: values.price,
          category: values.category,
          available: values.available === "true",
        });

        toast.success("Food item added successfully!", {
          description: `"${values.name}" has been added under "${values.category}".`,
        });

        clearConfirmation();
        closeDialog();
        return;
      }

      if (
        pendingAction === "edit" &&
        pendingFormValues &&
        editingItem
      ) {
        const values = pendingFormValues;

        updateMenuItem(editingItem.id, {
          name: values.name,
          price: values.price,
          category: values.category,
          available: values.available === "true",
        });

        toast.success("Food item updated successfully!", {
          description: `"${values.name}" has been updated.`,
        });

        clearConfirmation();
        closeDialog();
        return;
      }

      toast.error("Operation failed!", {
        description: "Unable to complete the operation. Please try again.",
      });

      clearConfirmation();
    } catch {
      toast.error("Something went wrong!", {
        description: "Your action could not be completed. Please try again.",
      });
    }
  };

  const handleToggleAvailability = (item: FoodItem) => {
    try {
      toggleAvailability(item.id);

      toast.success(
        item.available
          ? "Food item marked unavailable!"
          : "Food item marked available!",
        {
          description: item.name,
        },
      );
    } catch {
      toast.error("Availability update failed!", {
        description: `Could not update "${item.name}". Please try again.`,
      });
    }
  };

  // Category management handlers
  const handleAddCategorySubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const validation = categorySchema.safeParse({ name: newCategoryName });
    if (!validation.success) {
      const msg = validation.error.issues[0]?.message || "Invalid category name";
      setCategoryError(msg);
      toast.error(msg);
      return;
    }
    setCategoryError("");

    const trimmed = validation.data.name;
    const result = addCategory(trimmed);
    if (result.success) {
      toast.success(`Category "${trimmed}" created!`);
      setNewCategoryName("");
    } else {
      toast.error(result.message || "Could not add category");
    }
  };

  const handleInlineAddCategory = () => {
    const validation = categorySchema.safeParse({ name: inlineCategoryInput });
    if (!validation.success) {
      const msg = validation.error.issues[0]?.message || "Invalid category name";
      toast.error(msg);
      return;
    }

    const trimmed = validation.data.name;
    const result = addCategory(trimmed);
    if (result.success) {
      setValue("category", trimmed, { shouldValidate: true });
      setIsInlineCategoryActive(false);
      setInlineCategoryInput("");
      toast.success(`Category "${trimmed}" added and selected!`);
    } else {
      toast.error(result.message || "Could not add category");
    }
  };

  const promptDeleteCategory = (categoryName: string) => {
    setCategoryToDelete(categoryName);
    setDeleteCategoryWithItems(false);
  };

  const confirmDeleteCategory = () => {
    if (!categoryToDelete) return;
    const cat = categoryToDelete;
    const itemCount = categoryItemCounts[cat] || 0;

    deleteCategory(cat, deleteCategoryWithItems);

    if (categoryFilter.toLowerCase() === cat.toLowerCase()) {
      setCategoryFilter("All");
    }

    if (deleteCategoryWithItems && itemCount > 0) {
      toast.success(`Deleted category "${cat}" and ${itemCount} food items.`);
    } else {
      toast.success(`Category "${cat}" deleted.`);
    }

    setCategoryToDelete(null);
  };

  const confirmClearAllCategories = () => {
    clearAllCategories(deleteItemsOnClearCategories);
    setCategoryFilter("All");
    toast.success(
      deleteItemsOnClearCategories
        ? "All categories and dishes have been deleted."
        : "All categories deleted. Existing dishes are now uncategorized."
    );
    setClearAllCategoriesModalOpen(false);
  };

  // Bulk Remove Handlers
  const handleTriggerRemoveAll = (target: "all" | string) => {
    setRemoveAllTarget(target);
    setRemoveAllModalOpen(true);
  };

  const confirmRemoveAll = () => {
    if (removeAllTarget === "all") {
      const count = menuItems.length;
      removeAllItems();
      toast.success(`All ${count} food items have been removed.`);
    } else {
      const count = categoryItemCounts[removeAllTarget] || 0;
      removeAllItems(removeAllTarget);
      toast.success(`Removed all ${count} food items in category "${removeAllTarget}".`);
    }
    setRemoveAllModalOpen(false);
  };

  const confirmResetMenu = () => {
    resetMenuToDefault();
    setCategoryFilter("All");
    toast.success("Menu has been reset to default dishes and categories.");
    setResetMenuModalOpen(false);
  };

  const clearFilters = () => {
    setSearchTerm("");
    setCategoryFilter("All");
    setAvailabilityFilter("All");
    setCurrentPage(1);
  };

  const hasActiveFilters =
    searchTerm.trim() !== "" ||
    categoryFilter !== "All" ||
    availabilityFilter !== "All";

  const confirmation = {
    add: {
      title: "Add Food Item?",
      description: `Are you sure you want to add "${pendingFormValues?.name ?? ""}" to your menu?`,
      confirmText: "Yes, Add Item",
    },
    edit: {
      title: "Save Changes?",
      description: `Are you sure you want to save the changes to "${pendingFormValues?.name ?? ""}"?`,
      confirmText: "Save Changes",
    },
    delete: {
      title: "Delete Food Item?",
      description: `Are you sure you want to delete "${pendingDeleteItem?.name ?? ""}"? This action cannot be undone.`,
      confirmText: "Yes, Delete",
    },
  };

  const currentConfirmation =
    pendingAction !== null ? confirmation[pendingAction] : null;

  return (
    <div className="space-y-5">
      {/* Top Header Buttons */}
      <div className="flex flex-wrap items-center justify-end gap-2">
        {/* Manage Categories Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => setCategoryDialogOpen(true)}
          className="border-orange-200 bg-white text-orange-900 shadow-xs hover:bg-orange-50 hover:text-orange-950 font-medium"
        >
          <Tags className="mr-2 h-4 w-4 text-[#FF7A00]" />
          Manage Categories ({categories.length})
        </Button>

        {/* Reset Menu Button */}
        <Button
          type="button"
          variant="outline"
          onClick={() => setResetMenuModalOpen(true)}
          className="border-gray-200 bg-white text-gray-700 shadow-xs hover:bg-gray-50 hover:text-gray-900"
          title="Restore original sample menu items"
        >
          <RotateCcw className="mr-1.5 h-3.5 w-3.5 text-gray-500" />
          Reset Menu
        </Button>

        {/* Add Food Item Button */}
        <Button
          type="button"
          onClick={openAddDialog}
          className="bg-[#FF7A00] font-semibold text-white shadow-xs hover:bg-[#E66E00]"
        >
          <Plus className="mr-2 h-4 w-4" />
          Add Food Item
        </Button>
      </div>

      {/* Filter and Bulk Action Toolbar */}
      <div className="space-y-4 rounded-xl border border-orange-100 bg-white p-4 shadow-xs">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Search Field */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />

            <Input
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Search food items..."
              aria-label="Search food items"
              className="border-orange-200 bg-white text-gray-900 placeholder:text-gray-400 pl-9 pr-9 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00]"
            />

            {searchTerm && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Category Filter Dropdown */}
          <Select
            value={categoryFilter}
            onValueChange={(value) =>
              setCategoryFilter(value as CategoryFilter)
            }
          >
            <SelectTrigger
              aria-label="Filter by category"
              className="border-orange-200 bg-white text-gray-800 focus:ring-[#FF7A00]"
            >
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>

            <SelectContent className="border-orange-100 bg-white">
              <SelectItem value="All">All Categories ({menuItems.length})</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category} ({categoryItemCounts[category] || 0})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Availability Filter Dropdown */}
          <Select
            value={availabilityFilter}
            onValueChange={(value) =>
              setAvailabilityFilter(value as AvailabilityFilter)
            }
          >
            <SelectTrigger
              aria-label="Filter by availability"
              className="border-orange-200 bg-white text-gray-800 focus:ring-[#FF7A00]"
            >
              <SelectValue placeholder="Filter by availability" />
            </SelectTrigger>

            <SelectContent className="border-orange-100 bg-white">
              <SelectItem value="All">All Availability</SelectItem>
              <SelectItem value="Available">Available</SelectItem>
              <SelectItem value="Unavailable">Not Available</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Toolbar Footer: Showing Count & Bulk "Remove All" Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-orange-100 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
            <span>
              Showing{" "}
              <span className="font-semibold text-[#FF7A00]">
                {filteredItems.length}
              </span>{" "}
              of{" "}
              <span className="font-medium text-gray-900">
                {menuItems.length}
              </span>{" "}
              food items
            </span>

            {categoryFilter !== "All" && (
              <Badge
                variant="outline"
                className="border-orange-200 bg-orange-50 text-orange-900 font-medium"
              >
                Category: {categoryFilter}
              </Badge>
            )}

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-7 text-xs text-[#FF7A00] hover:bg-orange-50 hover:text-[#E66E00]"
              >
                <X className="mr-1 h-3.5 w-3.5" />
                Clear Filters
              </Button>
            )}
          </div>

          {/* Remove All Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* If a category is selected: Option to remove all items in this category */}
            {categoryFilter !== "All" ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleTriggerRemoveAll(categoryFilter)}
                  disabled={!categoryItemCounts[categoryFilter]}
                  className="border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 hover:text-red-800"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Remove All in &quot;{categoryFilter}&quot; ({categoryItemCounts[categoryFilter] || 0})
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => promptDeleteCategory(categoryFilter)}
                  className="text-xs text-gray-500 hover:bg-red-50 hover:text-red-700"
                >
                  Delete Category
                </Button>
              </div>
            ) : (
              /* If "All" is selected: Option to remove all items in menu */
              menuItems.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleTriggerRemoveAll("all")}
                  className="border-red-200 bg-red-50 text-red-700 hover:border-red-300 hover:bg-red-100 hover:text-red-800"
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  Remove All Food Items ({menuItems.length})
                </Button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Food Items Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-200/80 bg-white shadow-xs dark:border-zinc-800 dark:bg-zinc-900">
        <table className="w-full min-w-[700px] text-sm">
          <thead className="border-b border-slate-200/80 bg-slate-50/70 dark:border-zinc-800 dark:bg-zinc-850/60">
            <tr>
              <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("name")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Food Name
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </th>

              <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("category")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Category
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </th>

              <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("price")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Price
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </th>

              <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                <button
                  type="button"
                  onClick={() => handleSort("available")}
                  className="inline-flex items-center gap-2 hover:text-[#FF7A00] transition-colors"
                >
                  Availability
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </th>

              <th className="px-5 py-4 text-left font-semibold text-slate-900 dark:text-white">
                Actions
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
            {filteredItems.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-12 text-center">
                  <div className="flex flex-col items-center gap-2">
                    <Search className="h-8 w-8 text-gray-300" />

                    <p className="font-medium text-gray-900">
                      No food items found
                    </p>

                    <p className="text-sm text-gray-500">
                      {menuItems.length === 0
                        ? "Your menu is currently empty. Add your first dish or restore defaults!"
                        : "Try changing your search keywords or category filters."}
                    </p>

                    <div className="mt-2 flex items-center gap-2">
                      {menuItems.length === 0 ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            onClick={openAddDialog}
                            className="bg-[#FF7A00] text-white hover:bg-[#E66E00] font-semibold"
                          >
                            <Plus className="mr-1.5 h-4 w-4" />
                            Add Food Item
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setResetMenuModalOpen(true)}
                            className="border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                          >
                            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                            Restore Default Dishes
                          </Button>
                        </>
                      ) : (
                        hasActiveFilters && (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={clearFilters}
                            className="border-orange-200 text-[#FF7A00] hover:bg-orange-50 font-medium"
                          >
                            Clear Filters
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedItems.map((item) => (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-slate-50/60 dark:hover:bg-zinc-850/50"
                >
                  <td className="px-5 py-4 font-bold text-slate-900 dark:text-white">
                    {item.name}
                  </td>

                  <td className="px-5 py-4">
                    <Badge
                      variant="secondary"
                      className="border-slate-200 bg-slate-100 font-medium text-slate-800 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                    >
                      {item.category}
                    </Badge>
                  </td>

                  <td className="px-5 py-4 font-extrabold text-slate-900 dark:text-white">
                    ₹{item.price.toFixed(2)}
                  </td>

                  <td className="px-5 py-4">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(item)}
                      aria-label={`Change availability for ${item.name}`}
                      className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                        item.available
                          ? "border border-orange-200 bg-orange-50 text-[#FF7A00] hover:bg-orange-100"
                          : "border border-gray-200 bg-gray-50 text-gray-500 hover:bg-gray-100"
                      }`}
                    >
                      {item.available ? "Available" : "Not Available"}
                    </button>
                  </td>

                  <td className="px-5 py-4">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Edit ${item.name}`}
                        onClick={() => openEditDialog(item)}
                        className="border-gray-200 bg-white text-gray-600 hover:border-orange-300 hover:bg-orange-50 hover:text-[#FF7A00]"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>

                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        aria-label={`Delete ${item.name}`}
                        onClick={() => handleDelete(item)}
                        className="border-gray-200 bg-white text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* Pagination Controls Bar */}
        {filteredItems.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-slate-200/80 bg-slate-50/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900/60">
            {/* Left: Summary & Rows per page */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-zinc-400">
              <span>
                Showing <strong className="font-bold text-slate-900 dark:text-white">{startIndex + 1}</strong> to{" "}
                <strong className="font-bold text-slate-900 dark:text-white">{endIndex}</strong> of{" "}
                <strong className="font-bold text-slate-900 dark:text-white">{filteredItems.length}</strong> items
              </span>

              <div className="flex items-center gap-1.5 border-l border-slate-200 pl-3 dark:border-zinc-700">
                <span className="text-slate-500 dark:text-zinc-400">Rows per page:</span>
                <Select
                  value={String(pageSize)}
                  onValueChange={(val) => setPageSize(Number(val))}
                >
                  <SelectTrigger className="h-7 w-[68px] border-slate-200 bg-white text-xs font-bold text-slate-900 focus:ring-[#FF7A00] dark:border-zinc-700 dark:bg-zinc-800 dark:text-white">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="border-orange-100 bg-white">
                    <SelectItem value="5">5</SelectItem>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                    <SelectItem value="100">100</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Right: Page navigation buttons */}
            <div className="flex items-center gap-1 self-center sm:self-auto">
              {/* First Page */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(1)}
                className="size-8 border-gray-200 bg-white text-gray-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40"
                title="First Page"
                aria-label="First page"
              >
                <ChevronsLeft size={15} />
              </Button>

              {/* Previous Page */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="size-8 border-gray-200 bg-white text-gray-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40"
                title="Previous Page"
                aria-label="Previous page"
              >
                <ChevronLeft size={15} />
              </Button>

              {/* Page Number Buttons */}
              <div className="hidden items-center gap-1 sm:flex">
                {getPageNumbers().map((p, idx) =>
                  p === "..." ? (
                    <span
                      key={`ellipsis-${idx}`}
                      className="px-1 text-xs text-gray-400 select-none"
                    >
                      ...
                    </span>
                  ) : (
                    <Button
                      key={`page-${p}`}
                      type="button"
                      variant={currentPage === p ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(Number(p))}
                      className={`size-8 p-0 text-xs font-bold ${
                        currentPage === p
                          ? "bg-[#FF7A00] text-white hover:bg-[#E66E00] shadow-xs"
                          : "border-gray-200 bg-white text-gray-700 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00]"
                      }`}
                    >
                      {p}
                    </Button>
                  )
                )}
              </div>

              {/* Mobile Page indicator */}
              <span className="px-2 text-xs font-bold text-gray-800 sm:hidden">
                Page {currentPage} of {totalPages}
              </span>

              {/* Next Page */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="size-8 border-gray-200 bg-white text-gray-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40"
                title="Next Page"
                aria-label="Next page"
              >
                <ChevronRight size={15} />
              </Button>

              {/* Last Page */}
              <Button
                type="button"
                variant="outline"
                size="icon"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(totalPages)}
                className="size-8 border-gray-200 bg-white text-gray-600 hover:border-orange-200 hover:bg-orange-50 hover:text-[#FF7A00] disabled:opacity-40"
                title="Last Page"
                aria-label="Last page"
              >
                <ChevronsRight size={15} />
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Food Item Dialog */}
      <Dialog
        open={dialogOpen}
        onOpenChange={handleDialogOpenChange}
      >
        <DialogContent className="sm:max-w-[480px] border-[#FFEDD5] bg-white text-gray-900">
          <DialogHeader>
            <DialogTitle className="text-gray-900">
              {editingItem ? "Edit Food Item" : "Add Food Item"}
            </DialogTitle>

            <DialogDescription className="text-gray-500">
              Enter the food name, price, category, and availability.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onSubmit, onInvalid)}
            className="space-y-4"
            noValidate
          >
            {/* Dish Name */}
            <div className="space-y-1.5">
              <Label htmlFor="food-name" className="text-gray-700 font-semibold text-xs flex items-center gap-1">
                <span>Food Name</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>

              <Input
                id="food-name"
                placeholder="e.g. Masala Dosa"
                {...register("name")}
                className={`bg-white text-gray-900 placeholder:text-gray-400 ${
                  errors.name
                    ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-1 focus-visible:ring-red-500"
                    : "border-gray-200 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00]"
                }`}
              />

              {errors.name && (
                <p className="text-xs font-medium text-red-600 animate-in fade-in-50">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Dish Price */}
            <div className="space-y-1.5">
              <Label htmlFor="food-price" className="text-gray-700 font-semibold text-xs flex items-center gap-1">
                <span>Price (₹)</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>

              <Input
                id="food-price"
                type="number"
                step="any"
                {...register("price", { valueAsNumber: true })}
                className={`bg-white text-gray-900 placeholder:text-gray-400 ${
                  errors.price
                    ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-1 focus-visible:ring-red-500"
                    : "border-gray-200 focus-visible:border-[#FF7A00] focus-visible:ring-1 focus-visible:ring-[#FF7A00]"
                }`}
              />

              {errors.price && (
                <p className="text-xs font-medium text-red-600 animate-in fade-in-50">
                  {errors.price.message}
                </p>
              )}
            </div>

            {/* Category selection - works smoothly with or without existing categories */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-gray-700 font-semibold text-xs flex items-center gap-1">
                  <span>Category</span>
                  <span className="text-red-500 font-bold">*</span>
                </Label>
                {categories.length > 0 && !isInlineCategoryActive && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsInlineCategoryActive(true);
                      setInlineCategoryInput("");
                    }}
                    className="text-xs font-semibold text-[#FF7A00] hover:text-[#E66E00] hover:underline"
                  >
                    + Add New Category
                  </button>
                )}
              </div>

              {categories.length === 0 ? (
                /* When 0 categories exist: allow direct entry so dishes can be made */
                <div className="space-y-1.5 rounded-lg border border-amber-200 bg-amber-50/50 p-3">
                  <p className="text-xs font-semibold text-amber-800 flex items-center gap-1">
                    <span>Category Name (no categories exist yet)</span>
                    <span className="text-red-500 font-bold">*</span>
                  </p>
                  <Input
                    value={inlineCategoryInput || selectedCategory}
                    onChange={(e) => {
                      setInlineCategoryInput(e.target.value);
                      setValue("category", e.target.value, { shouldValidate: true });
                    }}
                    placeholder="e.g. Starters, Tiffin, Beverages"
                    className="h-9 border-amber-300 bg-white text-sm text-gray-900"
                  />
                  <p className="text-[11px] text-amber-700">
                    This category will be automatically created and saved for this dish.
                  </p>
                </div>
              ) : isInlineCategoryActive ? (
                /* When user clicks "+ Add New Category" */
                <div className="space-y-1.5 rounded-lg border border-orange-200 bg-orange-50/50 p-2.5">
                  <p className="text-xs font-medium text-gray-700 flex items-center gap-1">
                    <span>Create a new category:</span>
                    <span className="text-red-500 font-bold">*</span>
                  </p>
                  <div className="flex gap-2">
                    <Input
                      value={inlineCategoryInput}
                      onChange={(e) => {
                        setInlineCategoryInput(e.target.value);
                        setValue("category", e.target.value, { shouldValidate: true });
                      }}
                      placeholder="e.g. Desserts"
                      className="h-8 border-orange-300 bg-white text-xs text-gray-900"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleInlineAddCategory();
                        }
                      }}
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={handleInlineAddCategory}
                      className="h-8 bg-[#FF7A00] px-3 text-xs font-semibold text-white hover:bg-[#E66E00]"
                    >
                      Save
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setIsInlineCategoryActive(false);
                        setInlineCategoryInput("");
                        setValue("category", categories[0] || "");
                      }}
                      className="h-8 px-2 text-xs text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                /* Normal dropdown when categories exist */
                <Select
                  value={selectedCategory}
                  onValueChange={(value) =>
                    setValue("category", value as FoodCategory, {
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger className="border-gray-200 bg-white text-gray-900">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>

                  <SelectContent className="border-gray-200 bg-white">
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {errors.category && (
                <p className="text-xs font-medium text-red-600 animate-in fade-in-50">
                  {errors.category.message}
                </p>
              )}
            </div>

            {/* Availability */}
            <div className="space-y-1.5">
              <Label className="text-gray-700 font-semibold text-xs flex items-center gap-1">
                <span>Availability</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>

              <Select
                value={selectedAvailability}
                onValueChange={(value) =>
                  setValue(
                    "available",
                    value as "true" | "false",
                    { shouldValidate: true },
                  )
                }
              >
                <SelectTrigger className="border-gray-200 bg-white text-gray-900">
                  <SelectValue placeholder="Choose availability" />
                </SelectTrigger>

                <SelectContent className="border-gray-200 bg-white">
                  <SelectItem value="true">Available</SelectItem>
                  <SelectItem value="false">Not Available</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={closeDialog}
                className="border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-[#FF7A00] font-semibold text-white hover:bg-[#E66E00]"
              >
                {editingItem ? "Save Changes" : "Add Food Item"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Categories Modal */}
      <Dialog
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
      >
        <DialogContent className="sm:max-w-[500px] border-[#FFEDD5] bg-white text-gray-900">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-gray-900">
              <Tags className="h-5 w-5 text-[#FF7A00]" />
              Manage Categories
            </DialogTitle>
            <DialogDescription className="text-gray-500">
              Add new food categories, delete unwanted ones, or clear all categories.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Add Category Form */}
            <form
              onSubmit={handleAddCategorySubmit}
              className="space-y-1.5"
            >
              <Label className="text-xs font-semibold text-gray-700 flex items-center gap-1">
                <span>New Category Name</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>
              <div className="flex gap-2">
                <Input
                  value={newCategoryName}
                  onChange={(e) => {
                    setNewCategoryName(e.target.value);
                    if (categoryError) setCategoryError("");
                  }}
                  placeholder="New category name (e.g. Chinese, Desserts)..."
                  className={`bg-white text-gray-900 placeholder:text-gray-400 ${
                    categoryError
                      ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500"
                      : "border-gray-200 focus-visible:border-[#FF7A00] focus-visible:ring-[#FF7A00]"
                  }`}
                />
                <Button
                  type="submit"
                  className="bg-[#FF7A00] font-semibold text-white hover:bg-[#E66E00] shrink-0"
                >
                  <Plus className="mr-1 h-4 w-4" />
                  Add Category
                </Button>
              </div>
              {categoryError && (
                <p className="text-xs font-medium text-red-600 animate-in fade-in-50">
                  {categoryError}
                </p>
              )}
            </form>

            {/* Categories List */}
            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                  Existing Categories ({categories.length})
                </p>

                {categories.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setDeleteItemsOnClearCategories(false);
                      setClearAllCategoriesModalOpen(true);
                    }}
                    className="h-6 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700"
                  >
                    <Trash2 className="mr-1 h-3 w-3" />
                    Clear All Categories
                  </Button>
                )}
              </div>

              {categories.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-200 p-6 text-center">
                  <Tags className="mx-auto h-7 w-7 text-gray-400" />
                  <p className="mt-2 text-sm font-medium text-gray-900">No categories found</p>
                  <p className="mt-1 text-xs text-gray-500">
                    Add your first category above, or restore the default categories.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      resetMenuToDefault();
                      toast.success("Default categories restored.");
                    }}
                    className="mt-3 text-xs border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    Restore Default Categories
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 rounded-lg border border-gray-200">
                  {categories.map((cat) => {
                    const count = categoryItemCounts[cat] || 0;

                    return (
                      <div
                        key={cat}
                        className="flex items-center justify-between p-3 hover:bg-gray-50/50"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-medium text-gray-900">
                            {cat}
                          </span>
                          <Badge
                            variant="secondary"
                            className="bg-orange-50 text-orange-900 border border-orange-100 text-xs font-normal"
                          >
                            {count} {count === 1 ? "dish" : "dishes"}
                          </Badge>
                        </div>

                        <div className="flex items-center gap-1">
                          {/* Trash button is enabled for ALL categories, including the last one */}
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => promptDeleteCategory(cat)}
                            className="h-8 w-8 p-0 text-red-600 hover:bg-red-50 hover:text-red-700"
                            title={`Delete category "${cat}"`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setCategoryDialogOpen(false)}
              className="border-gray-200 bg-white text-gray-700 hover:bg-gray-100"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Single Category Confirmation Dialog */}
      <AlertDialog
        open={categoryToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setCategoryToDelete(null);
        }}
      >
        <AlertDialogContent className="border-[#FFEDD5] bg-white text-gray-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-gray-900">
              <AlertTriangle className="h-5 w-5 text-red-500" />
              Delete Category &quot;{categoryToDelete}&quot;?
            </AlertDialogTitle>

            <AlertDialogDescription asChild>
              <div className="space-y-3 pt-1 text-sm text-gray-600">
                <p>
                  Are you sure you want to delete the category{" "}
                  <strong className="text-gray-900">{categoryToDelete}</strong>?
                </p>

                {categories.length === 1 && (
                  <p className="rounded-md border border-amber-200 bg-amber-50 p-2 text-xs font-medium text-amber-800">
                    Note: This is your only remaining category. Deleting it will leave the menu with 0 categories. You can add new categories anytime or when adding a dish.
                  </p>
                )}

                {categoryToDelete && (categoryItemCounts[categoryToDelete] || 0) > 0 ? (
                  <div className="rounded-lg border border-red-200 bg-red-50/50 p-3 text-red-900 text-xs space-y-2">
                    <p className="font-semibold">
                      This category currently has {categoryItemCounts[categoryToDelete]} food item
                      {categoryItemCounts[categoryToDelete] !== 1 ? "s" : ""}.
                    </p>
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-red-600">
                      <input
                        type="checkbox"
                        checked={deleteCategoryWithItems}
                        onChange={(e) => setDeleteCategoryWithItems(e.target.checked)}
                        className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                      />
                      Also delete all {categoryItemCounts[categoryToDelete]} dishes belonging to this category
                    </label>
                    {!deleteCategoryWithItems && (
                      <p className="text-gray-500 italic">
                        (Unchecked: dishes will be kept and marked as Uncategorized)
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">
                    This category has no food items. It can be safely deleted.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setCategoryToDelete(null)}
              className="border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDeleteCategory();
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Delete Category
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Clear All Categories Confirmation Dialog */}
      <AlertDialog
        open={clearAllCategoriesModalOpen}
        onOpenChange={setClearAllCategoriesModalOpen}
      >
        <AlertDialogContent className="border-[#FFEDD5] bg-white text-gray-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-500">
              <Trash2 className="h-5 w-5" />
              Delete All {categories.length} Categories?
            </AlertDialogTitle>

            <AlertDialogDescription asChild>
              <div className="space-y-3 pt-1 text-sm text-gray-600">
                <p>
                  Are you sure you want to delete all <strong className="text-red-600">{categories.length} categories</strong>?
                </p>

                {menuItems.length > 0 && (
                  <div className="rounded-lg border border-red-200 bg-red-50/50 p-3 text-red-900 text-xs space-y-2">
                    <p className="font-semibold">
                      You currently have {menuItems.length} food items in your menu.
                    </p>
                    <label className="flex items-center gap-2 cursor-pointer font-medium text-red-600">
                      <input
                        type="checkbox"
                        checked={deleteItemsOnClearCategories}
                        onChange={(e) => setDeleteItemsOnClearCategories(e.target.checked)}
                        className="rounded border-gray-300 text-red-600 focus:ring-red-500"
                      />
                      Also delete all {menuItems.length} food items
                    </label>
                    {!deleteItemsOnClearCategories && (
                      <p className="text-gray-500 italic">
                        (Unchecked: dishes will be kept and marked as Uncategorized)
                      </p>
                    )}
                  </div>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setClearAllCategoriesModalOpen(false)}
              className="border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmClearAllCategories();
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Yes, Delete All Categories
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Remove All Items Dialog */}
      <AlertDialog
        open={removeAllModalOpen}
        onOpenChange={setRemoveAllModalOpen}
      >
        <AlertDialogContent className="border-[#FFEDD5] bg-white text-gray-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-500">
              <Trash2 className="h-5 w-5" />
              {removeAllTarget === "all"
                ? "Remove All Food Items?"
                : `Remove All in "${removeAllTarget}"?`}
            </AlertDialogTitle>

            <AlertDialogDescription asChild>
              <div className="space-y-2 pt-1 text-sm text-gray-600">
                {removeAllTarget === "all" ? (
                  <>
                    <p>
                      This will delete <strong className="text-red-600">all {menuItems.length} food items</strong> from your hotel menu.
                    </p>
                    <p className="text-xs text-gray-500">
                      You can easily restore the default menu anytime using the &quot;Reset Menu&quot; button.
                    </p>
                  </>
                ) : (
                  <p>
                    This will delete all{" "}
                    <strong className="text-red-600">
                      {categoryItemCounts[removeAllTarget] || 0} food items
                    </strong>{" "}
                    belonging to the &quot;{removeAllTarget}&quot; category.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter className="gap-2 sm:gap-0">
            <AlertDialogCancel
              onClick={() => setRemoveAllModalOpen(false)}
              className="border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmRemoveAll();
              }}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {removeAllTarget === "all" ? "Yes, Remove All Items" : "Yes, Remove Items"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Menu Confirmation Dialog */}
      <AlertDialog
        open={resetMenuModalOpen}
        onOpenChange={setResetMenuModalOpen}
      >
        <AlertDialogContent className="border-[#FFEDD5] bg-white text-gray-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-gray-900">
              <RotateCcw className="h-5 w-5 text-[#FF7A00]" />
              Reset Menu to Default?
            </AlertDialogTitle>

            <AlertDialogDescription className="text-gray-600">
              This will restore the standard hotel menu dishes (Idli, Dosa, Meals, Tea, Coffee, etc.) and reset default categories. Any custom dishes you added will be replaced.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => setResetMenuModalOpen(false)}
              className="border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmResetMenu();
              }}
              className="bg-[#FF7A00] text-white hover:bg-[#E66E00] font-semibold"
            >
              Yes, Reset Menu
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Single Item Add / Edit / Delete Confirmation Dialog */}
      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!open) {
            clearConfirmation();
          }
        }}
      >
        <AlertDialogContent className="border-[#FFEDD5] bg-white text-gray-900">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gray-900">
              {currentConfirmation?.title}
            </AlertDialogTitle>

            <AlertDialogDescription className="text-gray-600">
              {currentConfirmation?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={clearConfirmation}
              className="border-gray-200 bg-white text-gray-700 hover:bg-gray-50"
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleConfirmAction();
              }}
              className={
                pendingAction === "delete"
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-[#FF7A00] text-white hover:bg-[#E66E00] font-semibold"
              }
            >
              {currentConfirmation?.confirmText}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
