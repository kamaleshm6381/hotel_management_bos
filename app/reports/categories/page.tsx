import type { Metadata } from "next";
import { CategorySalesReportView } from "@/components/reports/category-sales-report-view";

export const metadata: Metadata = {
  title: "Category Sales Reports | EveryKadai POS",
  description: "Compare total items sold and percentage contribution by menu category.",
};

export default function CategorySalesReportsPage() {
  return (
    <div className="w-full">
      <CategorySalesReportView />
    </div>
  );
}
