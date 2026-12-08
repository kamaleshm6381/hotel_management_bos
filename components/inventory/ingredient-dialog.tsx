"use client";

import { useEffect, useState } from "react";
import { useForm, type FieldErrors } from "react-hook-form";
import { Boxes } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  INVENTORY_CATEGORIES,
  INVENTORY_UNITS,
  type InventoryCategory,
  type InventoryItem,
  type InventoryUnit,
} from "@/features/inventory/inventory.types";
import { useInventoryStore } from "@/stores/inventory.store";
import { zodResolver } from "@/lib/zod-resolver";
import {
  ingredientSchema,
  type IngredientFormData,
} from "@/lib/validations/inventory.schema";
import { cn } from "@/lib/utils";

interface IngredientDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  itemToEdit?: InventoryItem | null;
}

export function IngredientDialog({
  open,
  onOpenChange,
  itemToEdit,
}: IngredientDialogProps) {
  const isEditing = !!itemToEdit;
  const addIngredient = useInventoryStore((state) => state.addIngredient);
  const editIngredient = useInventoryStore((state) => state.editIngredient);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<IngredientFormData>({
    resolver: zodResolver(ingredientSchema),
    defaultValues: {
      name: "",
      category: "Grains",
      unit: "kg",
      initialStock: 0,
      minStockLevel: 5,
      notes: "",
    },
    mode: "onTouched",
  });

  const selectedCategory = watch("category");
  const selectedUnit = watch("unit");

  useEffect(() => {
    if (open) {
      queueMicrotask(() => setSubmitting(false));
      if (itemToEdit) {
        reset({
          name: itemToEdit.name,
          category: itemToEdit.category,
          unit: itemToEdit.unit,
          initialStock: itemToEdit.currentStock,
          minStockLevel: itemToEdit.minStockLevel,
          notes: itemToEdit.notes || "",
        });
      } else {
        reset({
          name: "",
          category: "Grains",
          unit: "kg",
          initialStock: 0,
          minStockLevel: 5,
          notes: "",
        });
      }
    }
  }, [open, itemToEdit, reset]);

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSubmitting(false);
    }
    onOpenChange(nextOpen);
  };

  const onFormSubmit = (data: IngredientFormData) => {
    if (submitting) return;
    setSubmitting(true);

    try {
      if (isEditing && itemToEdit) {
        editIngredient(itemToEdit.id, {
          name: data.name,
          category: data.category,
          unit: data.unit,
          minStockLevel: data.minStockLevel,
          notes: data.notes || undefined,
        });
        toast.success(`Updated "${data.name}" successfully.`);
      } else {
        const created = addIngredient({
          name: data.name,
          category: data.category,
          unit: data.unit,
          initialStock: data.initialStock,
          minStockLevel: data.minStockLevel,
          notes: data.notes || undefined,
        });
        if (!created) {
          setSubmitting(false);
          return;
        }
        toast.success(`Added "${data.name}" to inventory.`);
      }

      handleDialogOpenChange(false);
    } catch {
      setSubmitting(false);
      toast.error("Unable to save ingredient. Please try again.");
    }
  };

  const onInvalid = (formErrors: FieldErrors<IngredientFormData>) => {
    const firstKey = Object.keys(formErrors)[0] as keyof IngredientFormData;
    const message =
      formErrors[firstKey]?.message ||
      "Please fill in all mandatory fields marked with *";
    toast.error(message);
  };

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="max-h-[90vh] w-[calc(100%-1.5rem)] overflow-y-auto sm:max-w-[500px]">
        <DialogHeader className="border-b border-slate-200 pb-3.5 pr-6 dark:border-[#343A40]">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-red-200/80 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              <Boxes size={17} />
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-white">
                {isEditing ? "Edit Ingredient" : "Add New Raw Material"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-slate-400">
                {isEditing
                  ? "Update ingredient details and minimum stock alert threshold."
                  : "Register raw material for kitchen inventory tracking."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(onFormSubmit, onInvalid)}
          className="space-y-4 pt-1"
          noValidate
        >
          {/* Ingredient Name */}
          <div className="space-y-1.5">
            <Label
              htmlFor="ingredient-name"
              className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              <span>Ingredient Name</span>
              <span className="font-bold text-red-500">*</span>
            </Label>
            <Input
              id="ingredient-name"
              placeholder="e.g. Basmati Rice, Chicken, Cooking Oil"
              {...register("name")}
              className={cn(
                "h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15",
                errors.name &&
                  "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
              )}
            />
            {errors.name && (
              <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Category & Unit */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>Category</span>
                <span className="font-bold text-red-500">*</span>
              </Label>
              <Select
                value={selectedCategory}
                onValueChange={(val) =>
                  setValue("category", val as InventoryCategory, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15">
                  <SelectValue placeholder="Select Category" />
                </SelectTrigger>
                <SelectContent>
                  {INVENTORY_CATEGORIES.map((cat) => (
                    <SelectItem key={cat} value={cat}>
                      {cat}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && (
                <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                  {errors.category.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span>Measurement Unit</span>
                <span className="font-bold text-red-500">*</span>
              </Label>
              <Select
                value={selectedUnit}
                onValueChange={(val) =>
                  setValue("unit", val as InventoryUnit, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger className="h-10 w-full focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15">
                  <SelectValue placeholder="Select Unit" />
                </SelectTrigger>
                <SelectContent>
                  {INVENTORY_UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.unit && (
                <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                  {errors.unit.message}
                </p>
              )}
            </div>
          </div>

          {/* Initial Stock & Min Stock Level (with dynamic unit suffix) */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {!isEditing ? (
              <div className="space-y-1.5">
                <Label
                  htmlFor="initial-stock"
                  className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  <span>Initial Stock ({selectedUnit})</span>
                  <span className="font-bold text-red-500">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="initial-stock"
                    type="number"
                    min="0"
                    step="any"
                    {...register("initialStock", { valueAsNumber: true })}
                    className={cn(
                      "h-10 pr-16 financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15",
                      errors.initialStock &&
                        "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                    )}
                  />
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300">
                    {selectedUnit}
                  </span>
                </div>
                {errors.initialStock && (
                  <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                    {errors.initialStock.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Current Stock
                </Label>
                <div className="flex h-10 items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 financial-value dark:border-[#343A40] dark:bg-[#141619] dark:text-slate-200">
                  <span>{itemToEdit.currentStock}</span>
                  <span className="rounded-md border border-slate-200/80 bg-white px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-500 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300">
                    {selectedUnit}
                  </span>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label
                htmlFor="min-stock"
                className="flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                <span>Min Stock ({selectedUnit})</span>
                <span className="font-bold text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="min-stock"
                  type="number"
                  min="0"
                  step="any"
                  {...register("minStockLevel", { valueAsNumber: true })}
                  className={cn(
                    "h-10 pr-16 financial-value focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15",
                    errors.minStockLevel &&
                      "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                  )}
                />
                <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 text-[10.5px] font-semibold text-slate-600 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-300">
                  {selectedUnit}
                </span>
              </div>
              {errors.minStockLevel && (
                <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                  {errors.minStockLevel.message}
                </p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label
              htmlFor="ingredient-notes"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              Notes (Optional)
            </Label>
            <Input
              id="ingredient-notes"
              placeholder="e.g. Brand, storage location, vendor notes"
              {...register("notes")}
              className={cn(
                "h-10 focus-visible:border-[#A11D20] focus-visible:ring-[#A11D20]/15",
                errors.notes &&
                  "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
              )}
            />
            {errors.notes && (
              <p className="text-[11px] font-medium text-red-600 dark:text-red-400">
                {errors.notes.message}
              </p>
            )}
          </div>

          <DialogFooter className="border-t border-slate-200 pt-3.5 dark:border-[#343A40]">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleDialogOpenChange(false)}
              className="h-9.5"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting}
              className="h-9.5 bg-[#A11D20] px-4 font-semibold text-white hover:bg-[#7A1216] dark:bg-[#B91C1C] dark:hover:bg-[#DC2626]"
            >
              {submitting
                ? "Saving..."
                : isEditing
                ? "Save Changes"
                : "Add Ingredient"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
