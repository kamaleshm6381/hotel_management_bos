import type { Metadata } from "next";
import { SalesReportView } from "@/components/reports/sales-report-view";

export const metadata: Metadata = {
  title: "Sales Reports | EveryKadai POS",
  description:
    "Analyze settled restaurant sales revenue, daily totals, and monthly trends.",
};

export default function SalesReportsPage() {
  return (
    <div className="w-full">
      <SalesReportView />
    </div>
  );
}
