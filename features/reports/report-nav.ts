export type ReportNavId = "dashboard" | "sales" | "items" | "payments";

export interface ReportNavItem {
  id: ReportNavId;
  label: string;
  href: string;
  description: string;
}

/**
 * Curated sidebar & dashboard navigation for the essential restaurant reports.
 */
export const REPORT_NAV_ITEMS: ReportNavItem[] = [
  {
    id: "dashboard",
    label: "Reports Dashboard",
    href: "/reports",
    description: "Total sales, bills & payment overview",
  },
  {
    id: "sales",
    label: "Sales Reports",
    href: "/reports/sales",
    description: "Daily, monthly & date-wise sales",
  },
  {
    id: "items",
    label: "Item Sales Reports",
    href: "/reports/items",
    description: "Dish quantities & item revenue",
  },
  {
    id: "payments",
    label: "Payment Reports",
    href: "/reports/payments",
    description: "Cash, UPI, Card & Split breakdown",
  },
];
