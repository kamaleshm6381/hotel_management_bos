import type { Metadata } from "next";
import { CancelledBillsReportView } from "@/components/reports/cancelled-bills-report-view";

export const metadata: Metadata = {
  title: "Cancelled & Voided Bills | EveryKadai POS",
  description: "Audit cancelled and voided restaurant bills separately from sales revenue.",
};

export default function CancelledBillsReportsPage() {
  return (
    <div className="w-full">
      <CancelledBillsReportView />
    </div>
  );
}
