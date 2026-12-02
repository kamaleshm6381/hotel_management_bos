import type { Metadata } from "next";
import { BillsReportView } from "@/components/reports/bills-report-view";

export const metadata: Metadata = {
  title: "Bill / Invoice Reports | EveryKadai POS",
  description: "Search, inspect, print, and export restaurant bill records.",
};

export default function BillsReportsPage() {
  return (
    <div className="w-full">
      <BillsReportView />
    </div>
  );
}
