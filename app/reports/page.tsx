import type { Metadata } from "next";
import { ReportsDashboardView } from "@/components/reports/reports-dashboard-view";

export const metadata: Metadata = {
  title: "Reports & Analytics | EveryKadai POS",
  description:
    "Analyze restaurant sales, billing, payments, and inventory performance.",
};

export default function ReportsDashboardPage() {
  return (
    <div className="w-full">
      <ReportsDashboardView />
    </div>
  );
}
