"use client";

import { useEffect } from "react";
import { useForm } from "react-hook-form";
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

  const onFormSubmit = (data: IngredientFormData) => {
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
      addIngredient({
        name: data.name,
        category: data.category,
        unit: data.unit,
        initialStock: data.initialStock,
        minStockLevel: data.minStockLevel,
        notes: data.notes || undefined,
      });
      toast.success(`Added "${data.name}" to inventory.`);
    }

    onOpenChange(false);
  };

  const onInvalid = (formErrors: any) => {
    const firstKey = Object.keys(formErrors)[0];
    const message = formErrors[firstKey]?.message || "Please fill in all mandatory fields marked with *";
    toast.error(message);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-bold text-slate-900 dark:text-white">
            {isEditing ? "Edit Ingredient" : "Add New Raw Material"}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400">
            {isEditing
              ? "Update ingredient details and minimum stock alert threshold."
              : "Register raw material for inventory tracking."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onFormSubmit, onInvalid)} className="space-y-4 py-2" noValidate>
          {/* Ingredient Name */}
          <div className="space-y-1.5">
            <Label htmlFor="ingredient-name" className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
              <span>Ingredient Name</span>
              <span className="text-red-500 font-bold">*</span>
            </Label>
            <Input
              id="ingredient-name"
              placeholder="e.g. Rice, Chicken, Cooking Oil"
              {...register("name")}
              className={errors.name ? "border-red-500 focus-visible:ring-red-500" : ""}
            />
            {errors.name && (
              <p className="text-[11px] font-medium text-red-500 animate-in fade-in-50">
                {errors.name.message}
              </p>
            )}
          </div>

          {/* Category & Unit in grid */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                <span>Category</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>
              <Select
                value={selectedCategory}
                onValueChange={(val) =>
                  setValue("category", val as InventoryCategory, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger className="w-full">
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
                <p className="text-[11px] font-medium text-red-500">
                  {errors.category.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                <span>Measurement Unit</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>
              <Select
                value={selectedUnit}
                onValueChange={(val) =>
                  setValue("unit", val as InventoryUnit, {
                    shouldValidate: true,
                  })
                }
              >
                <SelectTrigger className="w-full">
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
                <p className="text-[11px] font-medium text-red-500">
                  {errors.unit.message}
                </p>
              )}
            </div>
          </div>

          {/* Initial Stock (Only for new items) & Min Stock Level */}
          <div className="grid grid-cols-2 gap-3">
            {!isEditing ? (
              <div className="space-y-1.5">
                <Label htmlFor="initial-stock" className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                  <span>Initial Stock ({selectedUnit})</span>
                  <span className="text-red-500 font-bold">*</span>
                </Label>
                <Input
                  id="initial-stock"
                  type="number"
                  min="0"
                  step="any"
                  {...register("initialStock", { valueAsNumber: true })}
                  className={errors.initialStock ? "border-red-500 focus-visible:ring-red-500" : ""}
                />
                {errors.initialStock && (
                  <p className="text-[11px] font-medium text-red-500 animate-in fade-in-50">
                    {errors.initialStock.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                  Current Stock
                </Label>
                <div className="flex h-9 items-center rounded-md border border-slate-200 bg-slate-50 px-3 text-sm font-semibold text-slate-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200">
                  {itemToEdit.currentStock} {itemToEdit.unit}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="min-stock" className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                <span>Min Stock Level ({selectedUnit})</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>
              <Input
                id="min-stock"
                type="number"
                min="0"
                step="any"
                {...register("minStockLevel", { valueAsNumber: true })}
                className={errors.minStockLevel ? "border-red-500 focus-visible:ring-red-500" : ""}
              />
              {errors.minStockLevel && (
                <p className="text-[11px] font-medium text-red-500 animate-in fade-in-50">
                  {errors.minStockLevel.message}
                </p>
              )}
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1.5">
            <Label htmlFor="ingredient-notes" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
              Notes (Optional)
            </Label>
            <Input
              id="ingredient-notes"
              placeholder="e.g. Brand, storage location, vendor notes"
              {...register("notes")}
              className={errors.notes ? "border-rose-500 focus-visible:ring-rose-500" : ""}
            />
            {errors.notes && (
              <p className="text-[11px] font-medium text-rose-500 animate-in fade-in-50">
                {errors.notes.message}
              </p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-[#FF7A00] hover:bg-[#E66E00] text-white font-semibold"
            >
              {isEditing ? "Save Changes" : "Add Ingredient"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
