import type { Metadata } from "next";
import { LowStockReportView } from "@/components/reports/low-stock-report-view";

export const metadata: Metadata = {
  title: "Low Stock Reports | EveryKadai POS",
  description: "Monitor low-stock and out-of-stock kitchen ingredients needing restock.",
};

export default function LowStockReportsPage() {
  return (
    <div className="w-full">
      <LowStockReportView />
    </div>
  );
}
