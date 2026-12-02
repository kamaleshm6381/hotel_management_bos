import type { Metadata } from "next";
import { ItemSalesReportView } from "@/components/reports/item-sales-report-view";

export const metadata: Metadata = {
  title: "Item Sales Reports | EveryKadai POS",
  description: "Track dish quantities sold, revenue, and average selling prices.",
};

export default function ItemSalesReportsPage() {
  return (
    <div className="w-full">
      <ItemSalesReportView />
    </div>
  );
}
