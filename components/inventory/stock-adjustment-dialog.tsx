"use client";

import { useEffect, useState } from "react";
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
  STOCK_IN_REASONS,
  STOCK_OUT_REASONS,
  type InventoryItem,
  type StockInReason,
  type StockOutReason,
} from "@/features/inventory/inventory.types";
import { useInventoryStore } from "@/stores/inventory.store";
import { AlertTriangle, ArrowDownRight, ArrowUpRight } from "lucide-react";
import { zodResolver } from "@/lib/zod-resolver";
import {
  stockAdjustmentSchema,
  type StockAdjustmentFormData,
} from "@/lib/validations/inventory.schema";

interface StockAdjustmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "add" | "reduce";
  ingredient: InventoryItem | null;
}

export function StockAdjustmentDialog({
  open,
  onOpenChange,
  mode,
  ingredient,
}: StockAdjustmentDialogProps) {
  const isAdd = mode === "add";
  const addStock = useInventoryStore((state) => state.addStock);
  const reduceStock = useInventoryStore((state) => state.reduceStock);

  const [confirmingReduce, setConfirmingReduce] = useState(false);
  const [stockExcessError, setStockExcessError] = useState("");

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors },
  } = useForm<StockAdjustmentFormData>({
    resolver: zodResolver(stockAdjustmentSchema),
    defaultValues: {
      quantity: 1,
      reason: isAdd ? "Purchase" : "Food Preparation",
      notes: "",
    },
    mode: "onTouched",
  });

  const quantity = watch("quantity");
  const reason = watch("reason");
  const notes = watch("notes") || "";

  useEffect(() => {
    if (open) {
      reset({
        quantity: 1,
        reason: isAdd ? "Purchase" : "Food Preparation",
        notes: "",
      });
      setConfirmingReduce(false);
      setStockExcessError("");
    }
  }, [open, isAdd, reset]);

  if (!ingredient) return null;

  const qtyNum = Number(quantity) || 0;
  const currentStock = ingredient.currentStock;
  const newStock = isAdd ? currentStock + qtyNum : currentStock - qtyNum;
  const isOverReducing = !isAdd && qtyNum > currentStock;

  const onPreSubmit = (data: StockAdjustmentFormData) => {
    if (!isAdd && data.quantity > currentStock) {
      setStockExcessError(
        `Cannot reduce ${data.quantity} ${ingredient.unit}. Current stock is only ${currentStock} ${ingredient.unit}.`
      );
      return;
    }
    setStockExcessError("");

    if (!isAdd) {
      setConfirmingReduce(true);
      return;
    }

    executeAdjustment(data);
  };

  const onInvalid = (formErrors: any) => {
    const firstKey = Object.keys(formErrors)[0];
    const message = formErrors[firstKey]?.message || "Please enter a valid quantity and select a reason.";
    toast.error(message);
  };

  const executeAdjustment = (data?: StockAdjustmentFormData) => {
    const finalQty = data ? data.quantity : qtyNum;
    const finalReason = data ? data.reason : reason;
    const finalNotes = data ? data.notes : notes;

    if (isAdd) {
      const res = addStock(ingredient.id, finalQty, finalReason, finalNotes || undefined);
      if (res.success) {
        toast.success(
          `Added ${finalQty} ${ingredient.unit} to ${ingredient.name}. New stock: ${newStock} ${ingredient.unit}`
        );
        onOpenChange(false);
      } else {
        toast.error(res.error || "Failed to add stock.");
      }
    } else {
      const res = reduceStock(ingredient.id, finalQty, finalReason, finalNotes || undefined);
      if (res.success) {
        toast.success(
          `Reduced ${finalQty} ${ingredient.unit} from ${ingredient.name}. New stock: ${newStock} ${ingredient.unit}`
        );
        onOpenChange(false);
      } else {
        toast.error(res.error || "Failed to reduce stock.");
        setConfirmingReduce(false);
      }
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <div
              className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                isAdd
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400"
                  : "bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400"
              }`}
            >
              {isAdd ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
            </div>
            <div>
              <DialogTitle className="text-base font-bold text-slate-900 dark:text-white">
                {isAdd ? "Add Stock (Stock In)" : "Reduce Stock (Stock Out)"}
              </DialogTitle>
              <DialogDescription className="text-xs text-slate-500 dark:text-zinc-400">
                {isAdd
                  ? "Record newly purchased or restocked inventory."
                  : "Record inventory consumed in kitchen or stock reductions."}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {confirmingReduce ? (
          <div className="space-y-4 py-2">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 space-y-2 dark:border-amber-900/60 dark:bg-amber-950/40">
              <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-sm">
                <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400" />
                Confirm Stock Reduction
              </div>
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Are you sure you want to deduct this quantity? This will immediately reduce
                inventory and record a stock out movement.
              </p>
              <div className="mt-3 space-y-1.5 rounded-md bg-white p-3 text-xs border border-amber-200 text-slate-700 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Ingredient:</span>
                  <span className="font-semibold text-slate-900 dark:text-white">{ingredient.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Quantity to Deduct:</span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    -{qtyNum} {ingredient.unit}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500 dark:text-zinc-400">Reason:</span>
                  <span className="font-medium text-slate-900 dark:text-white">{reason}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-1.5 font-bold dark:border-zinc-800">
                  <span>Resulting Stock:</span>
                  <span className={newStock === 0 ? "text-rose-600" : "text-slate-900 dark:text-white"}>
                    {newStock} {ingredient.unit}
                  </span>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmingReduce(false)}
              >
                Go Back
              </Button>
              <Button
                type="button"
                onClick={() => executeAdjustment()}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                Confirm Reduction
              </Button>
            </DialogFooter>
          </div>
        ) : (
          <form onSubmit={handleSubmit(onPreSubmit, onInvalid)} className="space-y-4 py-2" noValidate>
            {/* Ingredient summary banner */}
            <div className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 text-xs dark:border-zinc-800 dark:bg-zinc-900">
              <div>
                <span className="text-slate-500 dark:text-zinc-400">Ingredient:</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{ingredient.name}</p>
                <span className="text-[11px] text-slate-500 dark:text-zinc-400">{ingredient.category}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-500 dark:text-zinc-400">Current Stock:</span>
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {ingredient.currentStock} {ingredient.unit}
                </p>
                <span className="text-[11px] text-slate-400">
                  Min: {ingredient.minStockLevel} {ingredient.unit}
                </span>
              </div>
            </div>

            {/* Quantity Input with Zod validation */}
            <div className="space-y-1.5">
              <Label htmlFor="stock-qty" className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                <span>Quantity to {isAdd ? "Add" : "Reduce"} ({ingredient.unit})</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>
              <Input
                id="stock-qty"
                type="number"
                step="any"
                placeholder={`e.g. 5 ${ingredient.unit}`}
                {...register("quantity", { valueAsNumber: true })}
                className={errors.quantity || stockExcessError ? "border-red-500 focus-visible:ring-red-500" : ""}
                autoFocus
              />
              {errors.quantity && (
                <p className="text-[11px] font-medium text-red-500 animate-in fade-in-50">
                  {errors.quantity.message}
                </p>
              )}
              {stockExcessError && (
                <p className="text-[11px] font-medium text-red-500 animate-in fade-in-50">
                  {stockExcessError}
                </p>
              )}
            </div>

            {/* Live Stock Calculation Preview */}
            {qtyNum > 0 && (
              <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900">
                <div className="flex items-center justify-between text-slate-600 dark:text-zinc-400">
                  <span>Previous: {currentStock} {ingredient.unit}</span>
                  <span>
                    {isAdd ? "+" : "-"} {qtyNum} {ingredient.unit}
                  </span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    New: {Math.max(0, newStock)} {ingredient.unit}
                  </span>
                </div>
                {isOverReducing && (
                  <p className="mt-1 text-[11px] font-semibold text-red-600 dark:text-rose-400">
                    Warning: Cannot deduct more than available stock!
                  </p>
                )}
              </div>
            )}

            {/* Reason Select */}
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold text-slate-700 dark:text-zinc-300 flex items-center gap-1">
                <span>Reason</span>
                <span className="text-red-500 font-bold">*</span>
              </Label>
              <Select
                value={reason}
                onValueChange={(val) => setValue("reason", val, { shouldValidate: true })}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Reason" />
                </SelectTrigger>
                <SelectContent>
                  {isAdd
                    ? STOCK_IN_REASONS.map((r: StockInReason) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))
                    : STOCK_OUT_REASONS.map((r: StockOutReason) => (
                        <SelectItem key={r} value={r}>
                          {r}
                        </SelectItem>
                      ))
                  }
                </SelectContent>
              </Select>
              {errors.reason && (
                <p className="text-[11px] font-medium text-red-500">
                  {errors.reason.message}
                </p>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-1.5">
              <Label htmlFor="adjustment-notes" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
                Notes (Optional)
              </Label>
              <Input
                id="adjustment-notes"
                placeholder={
                  isAdd
                    ? "e.g. Purchased from local market, Bill #123"
                    : "e.g. Lunch meals preparation batch #1"
                }
                {...register("notes")}
              />
              {errors.notes && (
                <p className="text-[11px] font-medium text-rose-500">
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
                disabled={isOverReducing}
                className={
                  isAdd
                    ? "bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                    : "bg-rose-600 hover:bg-rose-700 text-white font-semibold"
                }
              >
                {isAdd ? "Add Stock" : "Proceed to Deduct"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
