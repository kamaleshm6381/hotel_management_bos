import type { Metadata } from "next";
import { StockMovementReportView } from "@/components/reports/stock-movement-report-view";

export const metadata: Metadata = {
  title: "Stock Movement Reports | EveryKadai POS",
  description: "Review chronological Stock In additions and Stock Out deductions.",
};

export default function StockMovementReportsPage() {
  return (
    <div className="w-full">
      <StockMovementReportView />
    </div>
  );
}
