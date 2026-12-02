import { Separator } from "@/components/ui/separator";

type BillSummaryProps = {
  subtotal: number;
  taxRate?: number;
};

export function BillSummary({ subtotal, taxRate = 0 }: BillSummaryProps) {
  const taxAmount = (subtotal * taxRate) / 100;
  const total = subtotal + taxAmount;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs sm:text-sm">
        <span className="font-medium text-slate-500 dark:text-slate-400">
          Subtotal
        </span>
        <span className="font-semibold text-slate-900 dark:text-white financial-value">
          ₹{subtotal.toFixed(2)}
        </span>
      </div>

      <div className="flex items-center justify-between text-xs sm:text-sm">
        <span className="font-medium text-slate-500 dark:text-slate-400">
          Tax ({taxRate}%)
        </span>
        <span className="font-semibold text-slate-900 dark:text-white financial-value">
          ₹{taxAmount.toFixed(2)}
        </span>
      </div>

      <Separator className="bg-slate-200 dark:bg-[#343A40]" />

      <div className="flex items-center justify-between gap-3 pt-0.5">
        <span className="text-sm font-bold uppercase tracking-wide text-slate-800 dark:text-slate-100">
          Grand Total
        </span>
        <span className="text-2xl font-extrabold text-[#991B1B] dark:text-red-400 financial-value">
          ₹{total.toFixed(2)}
        </span>
      </div>
    </div>
  );
}
