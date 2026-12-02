import type { Metadata } from "next";
import { InventoryReportView } from "@/components/reports/inventory-report-view";

export const metadata: Metadata = {
  title: "Inventory Reports | EveryKadai POS",
  description: "Inspect raw material stock levels, thresholds, and inventory status.",
};

export default function InventoryReportsPage() {
  return (
    <div className="w-full">
      <InventoryReportView />
    </div>
  );
}
