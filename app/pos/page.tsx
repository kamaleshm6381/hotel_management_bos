import type { Metadata } from "next";
import { PosTerminal } from "@/components/billing/pos-terminal";

export const metadata: Metadata = {
  title: "Billing Counter | EveryKadai",
  description:
    "EveryKadai Billing Counter / POS — create bills, manage orders, and process counter payments.",
};

export default function PosPage() {
  return <PosTerminal />;
}
