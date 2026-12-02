import type { Metadata } from "next";
import { TaxGstReportView } from "@/components/reports/tax-gst-report-view";

export const metadata: Metadata = {
  title: "Tax & GST Reports | EveryKadai POS",
  description: "Inspect stored taxable sales, GST amounts, and Non-GST invoice counts.",
};

export default function TaxReportsPage() {
  return (
    <div className="w-full">
      <TaxGstReportView />
    </div>
  );
}
