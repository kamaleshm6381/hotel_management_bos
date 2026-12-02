import type { Metadata } from "next";
import { PaymentReportView } from "@/components/reports/payment-report-view";

export const metadata: Metadata = {
  title: "Payment Reports | EveryKadai POS",
  description: "Review settled and pending amounts across Cash, UPI, Card, and Split payments.",
};

export default function PaymentReportsPage() {
  return (
    <div className="w-full">
      <PaymentReportView />
    </div>
  );
}
