import { Separator } from "@/components/ui/separator";

type BillSummaryProps = {
  subtotal: number;
  taxRate?: number;
};

export function BillSummary({
  subtotal,
  taxRate = 0,
}: BillSummaryProps) {
  const taxAmount = (subtotal * taxRate) / 100;
  const total = subtotal + taxAmount;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-600 dark:text-zinc-400">Subtotal</span>
        <span className="font-bold text-slate-900 dark:text-white">
          ₹{subtotal.toFixed(2)}
        </span>
      </div>

      <div className="flex items-center justify-between text-sm">
        <span className="font-medium text-slate-600 dark:text-zinc-400">
          Tax ({taxRate}%)
        </span>
        <span className="font-bold text-slate-900 dark:text-white">
          ₹{taxAmount.toFixed(2)}
        </span>
      </div>

      <Separator className="bg-slate-200 dark:bg-zinc-800" />

      <div className="flex items-center justify-between gap-3">
        <span className="text-base font-bold text-slate-900 dark:text-white">
          Total Amount
        </span>
        <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
          ₹{total.toFixed(2)}
        </span>
      </div>
    </div>
  );
}