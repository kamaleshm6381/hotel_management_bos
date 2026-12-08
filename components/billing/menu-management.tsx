"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { toast } from "sonner";
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  Tags,
  RotateCcw,
  AlertTriangle,
  UtensilsCrossed,
  ImagePlus,
  Upload,
} from "lucide-react";

import { usePermission } from "@/hooks/use-permission";
import { useMenuStore } from "@/stores/menu.store";
import type { FoodCategory, FoodItem } from "@/features/billing/menu.types";
import {
  processUploadedFoodImage,
  resolveFoodImageUrl,
} from "@/features/billing/menu-images";
import { FoodImage } from "@/components/billing/food-image";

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
import { PageHeader } from "@/components/common/page-header";
import { StatusBadge } from "@/components/common/status-badge";
import {
  DataTableContainer,
  ErpTable,
  TableEmptyState,
  TablePagination,
  TableScrollWrapper,
  TableSortHeader,
} from "@/components/common/data-table";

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
  imageUrl: "",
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

  const canCreateMenu = usePermission("menu.create");
  const canEditMenu = usePermission("menu.edit");
  const canDeleteMenu = usePermission("menu.delete");

  // Add / Edit Food Item Dialog
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<FoodItem | null>(null);

  // Single Item Add/Edit/Delete Confirmation
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);
  const [pendingDeleteItem, setPendingDeleteItem] = useState<FoodItem | null>(
    null
  );
  const [pendingFormValues, setPendingFormValues] =
    useState<MenuFormValues | null>(null);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>("All");
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>("All");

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
  const [clearAllCategoriesModalOpen, setClearAllCategoriesModalOpen] =
    useState(false);
  const [deleteItemsOnClearCategories, setDeleteItemsOnClearCategories] =
    useState(false);

  // Bulk Remove All Items Modal State
  const [removeAllModalOpen, setRemoveAllModalOpen] = useState(false);
  const [removeAllTarget, setRemoveAllTarget] = useState<"all" | string>("all");

  // Reset Menu to Default Modal State
  const [resetMenuModalOpen, setResetMenuModalOpen] = useState(false);

  // Dish Image Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageUploadError, setImageUploadError] = useState("");
  const [isProcessingImage, setIsProcessingImage] = useState(false);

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
  const watchedImageUrl = watch("imageUrl") || "";
  const isUploadedDataUrl = watchedImageUrl.startsWith("data:image/");

  useEffect(() => {
    try {
      loadMenu();
    } catch {
      toast.error("Failed to load food items!", {
        description: "Unable to load your menu. Please try again.",
      });
    }
  }, [loadMenu]);

  const effectiveCategoryFilter =
    categoryFilter !== "All" && !categories.includes(categoryFilter)
      ? "All"
      : categoryFilter;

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
      const matchesSearch = item.name.toLowerCase().includes(normalizedSearch);

      const matchesCategory =
        effectiveCategoryFilter === "All" ||
        item.category.toLowerCase() === effectiveCategoryFilter.toLowerCase();

      const matchesAvailability =
        availabilityFilter === "All" ||
        (availabilityFilter === "Available" && item.available) ||
        (availabilityFilter === "Unavailable" && !item.available);

      return matchesSearch && matchesCategory && matchesAvailability;
    });
  }, [
    sortedItems,
    searchTerm,
    effectiveCategoryFilter,
    availabilityFilter,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);

  const paginatedItems = useMemo(() => {
    const startIndex = (safeCurrentPage - 1) * pageSize;
    return filteredItems.slice(startIndex, startIndex + pageSize);
  }, [filteredItems, safeCurrentPage, pageSize]);

  const handleSort = (field: SortField) => {
    setCurrentPage(1);
    if (sortField === field) {
      setSortAscending((previous) => !previous);
    } else {
      setSortField(field);
      setSortAscending(true);
    }
  };

  const openAddDialog = () => {
    setEditingItem(null);
    setImageUploadError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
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
      imageUrl: "",
    });
    setDialogOpen(true);
  };

  const openEditDialog = (item: FoodItem) => {
    setEditingItem(item);
    setIsInlineCategoryActive(false);
    setInlineCategoryInput("");
    setImageUploadError("");
    if (fileInputRef.current) fileInputRef.current.value = "";

    reset({
      name: item.name,
      price: item.price,
      category: item.category,
      available: item.available ? "true" : "false",
      imageUrl: resolveFoodImageUrl(item) || "",
    });

    setDialogOpen(true);
  };

  const closeDialog = () => {
    setDialogOpen(false);
    setEditingItem(null);
    setIsInlineCategoryActive(false);
    setInlineCategoryInput("");
    setImageUploadError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    reset(defaultFormValues);
  };

  const handleDialogOpenChange = (open: boolean) => {
    setDialogOpen(open);
    if (!open) {
      setEditingItem(null);
      setIsInlineCategoryActive(false);
      setInlineCategoryInput("");
      setImageUploadError("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      reset(defaultFormValues);
    }
  };

  const handleImageFileChange = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setImageUploadError("");
    setIsProcessingImage(true);
    try {
      const dataUrl = await processUploadedFoodImage(file);
      setValue("imageUrl", dataUrl, { shouldValidate: true, shouldDirty: true });
      toast.success("Dish image ready to save");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Could not process selected image.";
      setImageUploadError(msg);
      toast.error(msg);
    } finally {
      setIsProcessingImage(false);
    }
  };

  const handleRemoveImage = () => {
    setImageUploadError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
    setValue("imageUrl", "", { shouldValidate: true, shouldDirty: true });
  };

  const onSubmit = (values: MenuFormValues) => {
    const name = values.name.trim();
    const price = Number(values.price);
    let category = values.category?.trim() || "";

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
        description:
          "Please specify or enter a category name for this dish.",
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

  const onInvalid = (formErrors: FieldErrors<MenuFormValues>) => {
    const firstKey = Object.keys(formErrors)[0] as keyof MenuFormValues;
    const message =
      formErrors[firstKey]?.message ||
      "Please fill in all mandatory fields marked with *";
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
        const cleanImageUrl = values.imageUrl?.trim() || undefined;

        addMenuItem({
          id: Date.now(),
          name: values.name,
          price: values.price,
          category: values.category,
          available: values.available === "true",
          ...(cleanImageUrl ? { imageUrl: cleanImageUrl } : {}),
        });

        toast.success("Food item added successfully!", {
          description: `"${values.name}" has been added under "${values.category}".`,
        });

        clearConfirmation();
        closeDialog();
        return;
      }

      if (pendingAction === "edit" && pendingFormValues && editingItem) {
        const values = pendingFormValues;

        updateMenuItem(editingItem.id, {
          name: values.name,
          price: values.price,
          category: values.category,
          available: values.available === "true",
          imageUrl: values.imageUrl?.trim() || "",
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
        }
      );
    } catch {
      toast.error("Availability update failed!", {
        description: `Could not update "${item.name}". Please try again.`,
      });
    }
  };

  const handleAddCategorySubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const validation = categorySchema.safeParse({ name: newCategoryName });
    if (!validation.success) {
      const msg =
        validation.error.issues[0]?.message || "Invalid category name";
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
      const msg =
        validation.error.issues[0]?.message || "Invalid category name";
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

    if (effectiveCategoryFilter.toLowerCase() === cat.toLowerCase()) {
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
      toast.success(
        `Removed all ${count} food items in category "${removeAllTarget}".`
      );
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
    effectiveCategoryFilter !== "All" ||
    availabilityFilter !== "All";

  const confirmation = {
    add: {
      title: "Add Food Item?",
      description: `Are you sure you want to add "${
        pendingFormValues?.name ?? ""
      }" to your menu?`,
      confirmText: "Yes, Add Item",
    },
    edit: {
      title: "Save Changes?",
      description: `Are you sure you want to save changes to "${
        pendingFormValues?.name ?? ""
      }"?`,
      confirmText: "Save Changes",
    },
    delete: {
      title: "Delete Food Item?",
      description: `Are you sure you want to delete "${
        pendingDeleteItem?.name ?? ""
      }"? This action cannot be undone.`,
      confirmText: "Yes, Delete",
    },
  };

  const currentConfirmation =
    pendingAction !== null ? confirmation[pendingAction] : null;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <PageHeader
        title="Menu Management"
        description="Add, update, categorize, and control counter availability for all restaurant dishes."
        icon={<UtensilsCrossed size={19} />}
        className="pb-4"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCategoryDialogOpen(true)}
              className="h-9 gap-1.5 font-semibold"
            >
              <Tags size={15} className="text-[#A11D20] dark:text-red-400" />
              <span>Manage Categories ({categories.length})</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setResetMenuModalOpen(true)}
              title="Restore original default menu items"
              className="h-9 gap-1.5 font-medium"
            >
              <RotateCcw size={14} />
              <span>Reset Menu</span>
            </Button>

            {canCreateMenu && (
              <Button
                type="button"
                onClick={openAddDialog}
                className="h-9 gap-1.5 bg-[#A11D20] font-semibold text-white shadow-xs hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
              >
                <Plus size={16} />
                <span>Add Food Item</span>
              </Button>
            )}
          </div>
        }
      />

      {/* Search, Filter & Bulk Actions Toolbar */}
      <div className="stat-card-erp space-y-3.5 p-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {/* Search Input */}
          <div className="group relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-colors duration-150 group-focus-within:text-[#A11D20] dark:group-focus-within:text-red-400" />
            <Input
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search food items..."
              aria-label="Search food items"
              className="h-9.5 bg-white pl-9 pr-9 focus-visible:border-[#A11D20] focus-visible:ring-3 focus-visible:ring-[#A11D20]/15 dark:bg-[#141619]"
            />
            {searchTerm && (
              <button
                type="button"
                aria-label="Clear search"
                title="Clear search"
                onClick={() => {
                  setSearchTerm("");
                  setCurrentPage(1);
                }}
                className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] dark:hover:bg-[#252A30] dark:hover:text-slate-200"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Category Filter */}
          <Select
            value={effectiveCategoryFilter}
            onValueChange={(value) => {
              setCategoryFilter(value as CategoryFilter);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by category"
              className="h-9.5 w-full"
            >
              <SelectValue placeholder="Filter by category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">
                All Categories ({menuItems.length})
              </SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category} ({categoryItemCounts[category] || 0})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Availability Filter */}
          <Select
            value={availabilityFilter}
            onValueChange={(value) => {
              setAvailabilityFilter(value as AvailabilityFilter);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger
              aria-label="Filter by availability"
              className="h-9.5 w-full"
            >
              <SelectValue placeholder="Filter by availability" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="All">All Availability</SelectItem>
              <SelectItem value="Available">Available</SelectItem>
              <SelectItem value="Unavailable">Unavailable</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Toolbar Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-[#343A40]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <span>
              Showing{" "}
              <span className="font-bold text-[#A11D20] dark:text-red-400 financial-value">
                {filteredItems.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold text-slate-900 dark:text-white financial-value">
                {menuItems.length}
              </span>{" "}
              food items
            </span>

            {effectiveCategoryFilter !== "All" && (
              <Badge variant="brand">Category: {effectiveCategoryFilter}</Badge>
            )}

            {availabilityFilter !== "All" && (
              <Badge variant="brand">Status: {availabilityFilter}</Badge>
            )}

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={clearFilters}
                className="h-7 gap-1 px-2 text-xs font-semibold text-[#A11D20] hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
              >
                <RotateCcw className="h-3 w-3" />
                Clear Filters
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {effectiveCategoryFilter !== "All" ? (
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    handleTriggerRemoveAll(effectiveCategoryFilter)
                  }
                  disabled={!categoryItemCounts[effectiveCategoryFilter]}
                  className="h-8 gap-1.5 border-red-200 bg-red-50/70 text-xs font-semibold text-red-700 hover:border-red-600 hover:bg-red-600 hover:text-white dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-600 dark:hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove All in &quot;{effectiveCategoryFilter}&quot; (
                  {categoryItemCounts[effectiveCategoryFilter] || 0})
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => promptDeleteCategory(effectiveCategoryFilter)}
                  className="h-8 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                >
                  Delete Category
                </Button>
              </div>
            ) : (
              menuItems.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleTriggerRemoveAll("all")}
                  className="h-8 gap-1.5 border-red-200 bg-red-50/70 text-xs font-semibold text-red-700 hover:border-red-600 hover:bg-red-600 hover:text-white dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300 dark:hover:bg-red-600 dark:hover:text-white"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove All Food Items ({menuItems.length})
                </Button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Food Items Table */}
      <DataTableContainer>
        <TableScrollWrapper>
          <ErpTable className="min-w-[760px] [&_th]:px-4 [&_th]:py-3 [&_td]:px-4 [&_td]:py-3">
            <thead>
              <tr>
                <th className="w-[68px]">Photo</th>
                <th>
                  <TableSortHeader
                    label="Food Name"
                    active={sortField === "name"}
                    direction={sortAscending ? "asc" : "desc"}
                    onClick={() => handleSort("name")}
                  />
                </th>
                <th>
                  <TableSortHeader
                    label="Category"
                    active={sortField === "category"}
                    direction={sortAscending ? "asc" : "desc"}
                    onClick={() => handleSort("category")}
                  />
                </th>
                <th className="text-right">
                  <TableSortHeader
                    label="Price"
                    align="right"
                    active={sortField === "price"}
                    direction={sortAscending ? "asc" : "desc"}
                    onClick={() => handleSort("price")}
                  />
                </th>
                <th className="text-center">
                  <TableSortHeader
                    label="Availability"
                    align="center"
                    active={sortField === "available"}
                    direction={sortAscending ? "asc" : "desc"}
                    onClick={() => handleSort("available")}
                  />
                </th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredItems.length === 0 ? (
                <TableEmptyState
                  colSpan={6}
                  icon={<Search size={22} />}
                  title={
                    menuItems.length === 0
                      ? "Your menu is empty"
                      : "No matching dishes found"
                  }
                  description={
                    menuItems.length === 0
                      ? "Add your first restaurant dish or restore the default menu catalog."
                      : "Try adjusting your search keywords, category, or availability filter."
                  }
                  action={
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      {menuItems.length === 0 ? (
                        <>
                          <Button
                            type="button"
                            size="sm"
                            onClick={openAddDialog}
                            className="gap-1.5 bg-[#A11D20] text-white hover:bg-[#7A1216]"
                          >
                            <Plus size={14} />
                            Add Food Item
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setResetMenuModalOpen(true)}
                            className="gap-1.5"
                          >
                            <RotateCcw size={13} />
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
                            className="gap-1.5 border-red-200 text-[#A11D20] hover:bg-red-50 dark:border-red-900/50 dark:text-red-400"
                          >
                            <RotateCcw size={13} />
                            Clear Filters
                          </Button>
                        )
                      )}
                    </div>
                  }
                />
              ) : (
                paginatedItems.map((item) => (
                  <tr
                    key={item.id}
                    className="even:bg-slate-50/40 dark:even:bg-white/[0.015]"
                  >
                    <td className="w-[68px]">
                      <FoodImage
                        src={resolveFoodImageUrl(item)}
                        alt={item.name}
                        variant="table"
                        muted={!item.available}
                        className="h-10 w-12 rounded-lg border border-slate-200/80 dark:border-[#343A40]"
                      />
                    </td>

                    <td
                      className={
                        item.available
                          ? "font-semibold text-slate-900 dark:text-white"
                          : "font-medium text-slate-500 dark:text-slate-400"
                      }
                    >
                      {item.name}
                    </td>

                    <td>
                      <span className="inline-flex h-6 items-center rounded-md border border-slate-200 bg-slate-100 px-2.5 text-xs font-medium text-slate-700 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-200">
                        {item.category}
                      </span>
                    </td>

                    <td className="text-right font-bold text-slate-900 dark:text-white financial-value whitespace-nowrap">
                      ₹{item.price.toFixed(2)}
                    </td>

                    <td className="text-center whitespace-nowrap">
                      {canEditMenu ? (
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(item)}
                          aria-label={`Change availability for ${item.name}`}
                          title="Click to toggle availability"
                          className="cursor-pointer rounded-full transition-opacity duration-150 hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] focus-visible:ring-offset-1"
                        >
                          <StatusBadge
                            status={item.available ? "Available" : "Unavailable"}
                            className="min-w-[98px] justify-center"
                          />
                        </button>
                      ) : (
                        <StatusBadge
                          status={item.available ? "Available" : "Unavailable"}
                          className="min-w-[98px] justify-center"
                        />
                      )}
                    </td>

                    <td className="text-center whitespace-nowrap">
                      <div className="inline-flex items-center justify-center gap-1.5">
                        {canEditMenu && (
                          <button
                            type="button"
                            aria-label={`Edit ${item.name}`}
                            title="Edit Food Item"
                            onClick={() => openEditDialog(item)}
                            className="table-action-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] hover:border-[#A11D20]/45 hover:bg-red-50/60 hover:text-[#A11D20] dark:hover:border-red-500/45 dark:hover:bg-red-950/35 dark:hover:text-red-400"
                          >
                            <Pencil size={14} />
                          </button>
                        )}

                        {canDeleteMenu && (
                          <button
                            type="button"
                            aria-label={`Delete ${item.name}`}
                            title="Delete Food Item"
                            onClick={() => handleDelete(item)}
                            className="table-action-btn focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </ErpTable>
        </TableScrollWrapper>

        {filteredItems.length > 0 && (
          <TablePagination
            currentPage={safeCurrentPage}
            totalPages={totalPages}
            totalItems={filteredItems.length}
            pageSize={pageSize}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setCurrentPage(1);
            }}
            itemLabel="food items"
          />
        )}
      </DataTableContainer>

      {/* Add / Edit Food Item Dialog */}
      <Dialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[500px]">
          <DialogHeader className="border-b border-slate-200 pb-3 dark:border-[#343A40]">
            <DialogTitle className="text-base font-bold text-slate-900 dark:text-white">
              {editingItem ? "Edit Food Item" : "Add Food Item"}
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              Enter the food name, dish photo, price, category, and counter
              availability.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit(onSubmit, onInvalid)}
            className="space-y-4 pt-1"
            noValidate
          >
            {/* Dish Image (Optional) */}
            <div className="space-y-2 rounded-xl border border-slate-200/90 bg-slate-50/60 p-3 dark:border-[#343A40] dark:bg-[#191C20]">
              <div className="flex items-center justify-between gap-2">
                <Label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  <ImagePlus
                    size={14}
                    className="text-[#A11D20] dark:text-red-400"
                  />
                  <span>Food Image (Optional)</span>
                </Label>
                <span className="text-[11px] text-slate-400 dark:text-slate-500">
                  PNG, JPG, WEBP · Max 2 MB
                </span>
              </div>

              <div className="flex items-center gap-3">
                <FoodImage
                  src={watchedImageUrl || undefined}
                  alt={editingItem?.name || "Food preview"}
                  variant="preview"
                  className="h-20 w-24 rounded-xl border border-slate-200 dark:border-[#343A40]"
                />

                <div className="min-w-0 flex-1 space-y-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    aria-label="Upload dish image file"
                    className="hidden"
                    onChange={handleImageFileChange}
                  />

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={isProcessingImage}
                      onClick={() => fileInputRef.current?.click()}
                      className="h-8 gap-1.5 px-2.5 text-xs font-semibold"
                    >
                      <Upload size={13} />
                      <span>
                        {isProcessingImage
                          ? "Processing..."
                          : watchedImageUrl
                          ? "Replace Photo"
                          : "Upload Photo"}
                      </span>
                    </Button>

                    {watchedImageUrl && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={handleRemoveImage}
                        className="h-8 gap-1 px-2 text-xs font-medium text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                      >
                        <X size={13} />
                        <span>Remove</span>
                      </Button>
                    )}
                  </div>

                  <Input
                    id="food-image-url"
                    type="url"
                    value={isUploadedDataUrl ? "" : watchedImageUrl}
                    onChange={(event) => {
                      setImageUploadError("");
                      setValue("imageUrl", event.target.value, {
                        shouldValidate: true,
                        shouldDirty: true,
                      });
                    }}
                    placeholder={
                      isUploadedDataUrl
                        ? "Uploaded photo active — paste URL to replace"
                        : "Or paste image URL (https://... or /images/menu/...)"
                    }
                    aria-label="Food image URL"
                    className="h-8.5 bg-white text-xs dark:bg-[#141619]"
                  />
                </div>
              </div>

              {(imageUploadError || errors.imageUrl) && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {imageUploadError || errors.imageUrl?.message}
                </p>
              )}
            </div>
            {/* Food Name */}
            <div className="space-y-1.5">
              <Label
                htmlFor="food-name"
                className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>Food Name</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>

              <Input
                id="food-name"
                placeholder="e.g. Masala Dosa"
                {...register("name")}
                className={
                  errors.name
                    ? "border-red-500 focus-visible:ring-red-500/20"
                    : ""
                }
              />

              {errors.name && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.name.message}
                </p>
              )}
            </div>

            {/* Price */}
            <div className="space-y-1.5">
              <Label
                htmlFor="food-price"
                className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>Price (₹)</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>

              <Input
                id="food-price"
                type="number"
                step="any"
                {...register("price", { valueAsNumber: true })}
                className={
                  errors.price
                    ? "border-red-500 focus-visible:ring-red-500/20"
                    : "financial-value"
                }
              />

              {errors.price && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.price.message}
                </p>
              )}
            </div>

            {/* Category */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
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
                    className="cursor-pointer text-xs font-semibold text-[#991B1B] hover:underline dark:text-red-400"
                  >
                    + Add New Category
                  </button>
                )}
              </div>

              {categories.length === 0 ? (
                <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/35">
                  <p className="flex items-center gap-1 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <span>Category Name (no categories exist yet)</span>
                    <span className="text-red-500 font-bold">*</span>
                  </p>
                  <Input
                    value={inlineCategoryInput || selectedCategory}
                    onChange={(e) => {
                      setInlineCategoryInput(e.target.value);
                      setValue("category", e.target.value, {
                        shouldValidate: true,
                      });
                    }}
                    placeholder="e.g. Starters, Tiffin, Beverages"
                    className="h-9 text-sm"
                  />
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    This category will be automatically created and saved for
                    this dish.
                  </p>
                </div>
              ) : isInlineCategoryActive ? (
                <div className="space-y-1.5 rounded-xl border border-red-200 bg-red-50/50 p-3 dark:border-red-900/50 dark:bg-red-950/30">
                  <p className="flex items-center gap-1 text-xs font-medium text-slate-700 dark:text-slate-200">
                    <span>Create a new category:</span>
                    <span className="text-red-500 font-bold">*</span>
                  </p>
                  <div className="flex gap-2">
                    <Input
                      value={inlineCategoryInput}
                      onChange={(e) => {
                        setInlineCategoryInput(e.target.value);
                        setValue("category", e.target.value, {
                          shouldValidate: true,
                        });
                      }}
                      placeholder="e.g. Desserts"
                      className="h-8 text-xs"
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
                      className="h-8 px-3 text-xs font-semibold"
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
                      className="h-8 px-2 text-xs"
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <Select
                  value={selectedCategory}
                  onValueChange={(value) =>
                    setValue("category", value as FoodCategory, {
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>

                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}

              {errors.category && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {errors.category.message}
                </p>
              )}
            </div>

            {/* Availability */}
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>Availability</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>

              <Select
                value={selectedAvailability}
                onValueChange={(value) =>
                  setValue("available", value as "true" | "false", {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Choose availability" />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="true">Available</SelectItem>
                  <SelectItem value="false">Unavailable</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <DialogFooter className="border-t border-slate-200 pt-3 dark:border-[#343A40]">
              <Button type="button" variant="outline" onClick={closeDialog}>
                Cancel
              </Button>

              <Button
                type="submit"
                disabled={isSubmitting}
                className="font-semibold"
              >
                {editingItem ? "Save Changes" : "Add Food Item"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Categories Modal */}
      <Dialog open={categoryDialogOpen} onOpenChange={setCategoryDialogOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader className="border-b border-slate-200 pb-3 dark:border-[#343A40]">
            <DialogTitle className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
              <Tags
                size={18}
                className="text-[#991B1B] dark:text-red-400"
              />
              <span>Manage Categories</span>
            </DialogTitle>
            <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
              Add new food categories, remove unused ones, or clear all
              categories.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            {/* Add Category Form */}
            <form onSubmit={handleAddCategorySubmit} className="space-y-1.5">
              <Label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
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
                  className={
                    categoryError
                      ? "border-red-500 focus-visible:ring-red-500/20"
                      : ""
                  }
                />
                <Button type="submit" className="shrink-0 gap-1 font-semibold">
                  <Plus size={15} />
                  <span>Add</span>
                </Button>
              </div>
              {categoryError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">
                  {categoryError}
                </p>
              )}
            </form>

            {/* Categories List */}
            <div className="erp-scroll max-h-[300px] space-y-2 overflow-y-auto pr-1">
              <div className="flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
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
                    className="h-6 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:text-red-400 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="mr-1 h-3 w-3" />
                    Clear All
                  </Button>
                )}
              </div>

              {categories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center dark:border-[#343A40]">
                  <Tags className="mx-auto h-7 w-7 text-slate-400" />
                  <p className="mt-2 text-sm font-medium text-slate-900 dark:text-white">
                    No categories found
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Add your first category above, or restore the default
                    categories.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      resetMenuToDefault();
                      toast.success("Default categories restored.");
                    }}
                    className="mt-3 gap-1.5 text-xs"
                  >
                    <RotateCcw size={13} />
                    Restore Default Categories
                  </Button>
                </div>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 dark:divide-[#343A40] dark:border-[#343A40]">
                  {categories.map((cat) => {
                    const count = categoryItemCounts[cat] || 0;

                    return (
                      <div
                        key={cat}
                        className="flex items-center justify-between p-3 hover:bg-slate-50/70 dark:hover:bg-[#252A30]/60"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-semibold text-slate-900 dark:text-white">
                            {cat}
                          </span>
                          <Badge variant="brand">
                            {count} {count === 1 ? "dish" : "dishes"}
                          </Badge>
                        </div>

                        <button
                          type="button"
                          onClick={() => promptDeleteCategory(cat)}
                          className="table-action-btn hover:border-red-300 hover:bg-red-50 hover:text-red-600 dark:hover:border-red-800 dark:hover:bg-red-950/40 dark:hover:text-red-400"
                          title={`Delete category "${cat}"`}
                          aria-label={`Delete category "${cat}"`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="border-t border-slate-200 pt-3 dark:border-[#343A40]">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCategoryDialogOpen(false)}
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-slate-900 dark:text-white">
              <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-400" />
              Delete Category &quot;{categoryToDelete}&quot;?
            </AlertDialogTitle>

            <AlertDialogDescription asChild>
              <div className="space-y-3 pt-1 text-sm text-slate-600 dark:text-slate-300">
                <p>
                  Are you sure you want to delete the category{" "}
                  <strong className="text-slate-900 dark:text-white">
                    {categoryToDelete}
                  </strong>
                  ?
                </p>

                {categories.length === 1 && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs font-medium text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-300">
                    Note: This is your only remaining category. Deleting it will
                    leave the menu with 0 categories.
                  </p>
                )}

                {categoryToDelete &&
                (categoryItemCounts[categoryToDelete] || 0) > 0 ? (
                  <div className="space-y-2 rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                    <p className="font-semibold">
                      This category currently has{" "}
                      {categoryItemCounts[categoryToDelete]} food{" "}
                      {categoryItemCounts[categoryToDelete] === 1
                        ? "item"
                        : "items"}
                      .
                    </p>
                    <label className="flex cursor-pointer items-center gap-2 font-medium text-red-700 dark:text-red-300">
                      <input
                        type="checkbox"
                        checked={deleteCategoryWithItems}
                        onChange={(e) =>
                          setDeleteCategoryWithItems(e.target.checked)
                        }
                        className="rounded border-slate-300 text-red-600 focus:ring-red-500"
                      />
                      Also delete all {categoryItemCounts[categoryToDelete]}{" "}
                      dishes belonging to this category
                    </label>
                    {!deleteCategoryWithItems && (
                      <p className="italic text-slate-500 dark:text-slate-400">
                        (Unchecked: dishes will be kept and marked as
                        Uncategorized)
                      </p>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    This category has no food items and can be safely deleted.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setCategoryToDelete(null)}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmDeleteCategory();
              }}
              className="bg-red-600 text-white hover:bg-red-700 font-semibold"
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <Trash2 className="h-5 w-5" />
              Delete All {categories.length} Categories?
            </AlertDialogTitle>

            <AlertDialogDescription asChild>
              <div className="space-y-3 pt-1 text-sm text-slate-600 dark:text-slate-300">
                <p>
                  Are you sure you want to delete all{" "}
                  <strong className="text-red-600 dark:text-red-400">
                    {categories.length} categories
                  </strong>
                  ?
                </p>

                {menuItems.length > 0 && (
                  <div className="space-y-2 rounded-xl border border-red-200 bg-red-50/70 p-3 text-xs text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200">
                    <p className="font-semibold">
                      You currently have {menuItems.length} food items in your
                      menu.
                    </p>
                    <label className="flex cursor-pointer items-center gap-2 font-medium text-red-700 dark:text-red-300">
                      <input
                        type="checkbox"
                        checked={deleteItemsOnClearCategories}
                        onChange={(e) =>
                          setDeleteItemsOnClearCategories(e.target.checked)
                        }
                        className="rounded border-slate-300 text-red-600 focus:ring-red-500"
                      />
                      Also delete all {menuItems.length} food items
                    </label>
                    {!deleteItemsOnClearCategories && (
                      <p className="italic text-slate-500 dark:text-slate-400">
                        (Unchecked: dishes will be kept and marked as
                        Uncategorized)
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
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmClearAllCategories();
              }}
              className="bg-red-600 text-white hover:bg-red-700 font-semibold"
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-red-600 dark:text-red-400">
              <Trash2 className="h-5 w-5" />
              {removeAllTarget === "all"
                ? "Remove All Food Items?"
                : `Remove All in "${removeAllTarget}"?`}
            </AlertDialogTitle>

            <AlertDialogDescription asChild>
              <div className="space-y-2 pt-1 text-sm text-slate-600 dark:text-slate-300">
                {removeAllTarget === "all" ? (
                  <>
                    <p>
                      This will delete{" "}
                      <strong className="text-red-600 dark:text-red-400">
                        all {menuItems.length} food items
                      </strong>{" "}
                      from your restaurant menu.
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      You can restore the default menu anytime using &quot;Reset
                      Menu&quot;.
                    </p>
                  </>
                ) : (
                  <p>
                    This will delete all{" "}
                    <strong className="text-red-600 dark:text-red-400">
                      {categoryItemCounts[removeAllTarget] || 0} food items
                    </strong>{" "}
                    belonging to &quot;{removeAllTarget}&quot;.
                  </p>
                )}
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setRemoveAllModalOpen(false)}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmRemoveAll();
              }}
              className="bg-red-600 text-white hover:bg-red-700 font-semibold"
            >
              {removeAllTarget === "all"
                ? "Yes, Remove All Items"
                : "Yes, Remove Items"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reset Menu Confirmation Dialog */}
      <AlertDialog
        open={resetMenuModalOpen}
        onOpenChange={setResetMenuModalOpen}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2 text-slate-900 dark:text-white">
              <RotateCcw className="h-5 w-5 text-[#991B1B] dark:text-red-400" />
              Reset Menu to Default?
            </AlertDialogTitle>

            <AlertDialogDescription className="text-xs text-slate-600 dark:text-slate-300">
              This will restore the standard restaurant menu dishes (Idli, Dosa,
              Meals, Tea, Coffee, etc.) and reset default categories. Any custom
              dishes you added will be replaced.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setResetMenuModalOpen(false)}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                confirmResetMenu();
              }}
              className="bg-[#991B1B] text-white hover:bg-[#7A1216] font-semibold dark:bg-[#B91C1C]"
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
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-slate-900 dark:text-white">
              {currentConfirmation?.title}
            </AlertDialogTitle>

            <AlertDialogDescription className="text-xs text-slate-600 dark:text-slate-300">
              {currentConfirmation?.description}
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel onClick={clearConfirmation}>
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault();
                handleConfirmAction();
              }}
              className={
                pendingAction === "delete"
                  ? "bg-red-600 text-white hover:bg-red-700 font-semibold"
                  : "bg-[#991B1B] text-white hover:bg-[#7A1216] font-semibold dark:bg-[#B91C1C]"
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
