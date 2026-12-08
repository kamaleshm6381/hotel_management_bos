import type { Metadata } from "next";
import { BillingHistory } from "@/components/billing/billing-history";

export const metadata: Metadata = {
  title: "Bill History | EveryKadai",
  description:
    "View invoices, settlement records, and billing history in EveryKadai.",
};

export default function BillsPage() {
  return (
    <div className="w-full">
      <BillingHistory />
    </div>
  );
}
