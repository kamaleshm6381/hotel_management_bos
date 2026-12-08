import type {
  FeatureDefinition,
  FeatureId,
} from "./feature-controls.types";

export const FEATURE_CATALOG: FeatureDefinition[] = [
  {
    id: "billing_pos",
    name: "Billing & POS",
    description:
      "Counter POS terminal, billing overview analytics, and invoice history.",
    category: "module",
    routes: ["/pos", "/overview", "/bills", "/history", "/"],
    permissionPages: ["billing", "overview", "history"],
    defaultEnabled: true,
    disableWarning:
      "Disabling Billing & POS will block all counter billing, invoice creation, and bill history routes for restaurant staff until re-enabled.",
  },
  {
    id: "menu_management",
    name: "Menu Management",
    description:
      "Create, edit, categorize, and manage dish pricing and availability.",
    category: "module",
    routes: ["/menu"],
    permissionPages: ["menu"],
    defaultEnabled: true,
    disableWarning:
      "Disabling Menu Management will block access to dish catalog editing and menu category management for all restaurant users.",
  },
  {
    id: "inventory",
    name: "Inventory",
    description:
      "Ingredient stock tracking, low-stock alerts, and stock movement adjustments.",
    category: "module",
    routes: ["/inventory"],
    permissionPages: ["inventory"],
    defaultEnabled: true,
    disableWarning:
      "Disabling Inventory will block access to stock levels, ingredient management, and stock adjustments for all restaurant users.",
  },
  {
    id: "reports",
    name: "Reports",
    description:
      "Sales, item-wise, payment, inventory, and GST/tax analytics reports.",
    category: "module",
    routes: ["/reports"],
    permissionPages: ["reports"],
    defaultEnabled: true,
    disableWarning:
      "Disabling Reports will block access to all report dashboards and analytics pages. Other restaurant modules will remain unaffected.",
  },
  {
    id: "csv_export",
    name: "CSV Export",
    description:
      "Allow downloading spreadsheet CSV files from Reports & Analytics.",
    category: "export",
    routes: [],
    permissionPages: [],
    defaultEnabled: true,
    disableWarning:
      "Disabling CSV Export will block all CSV file downloads across report pages while keeping Reports viewable.",
  },
  {
    id: "pdf_export",
    name: "PDF Export",
    description:
      "Allow downloading formatted PDF files from report and export workflows.",
    category: "export",
    routes: [],
    permissionPages: [],
    defaultEnabled: true,
    disableWarning:
      "Disabling PDF Export will block all PDF export downloads while keeping native printing and Reports viewable.",
  },
];

export const FEATURE_MAP: Record<FeatureId, FeatureDefinition> =
  FEATURE_CATALOG.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<FeatureId, FeatureDefinition>
  );

export function getFeatureForRoute(pathname: string): FeatureId | null {
  for (const feature of FEATURE_CATALOG) {
    for (const route of feature.routes) {
      if (route === "/") {
        if (pathname === "/") return feature.id;
      } else if (pathname === route || pathname.startsWith(`${route}/`)) {
        return feature.id;
      }
    }
  }
  return null;
}

export function getFeatureForPermissionPage(pageId: string): FeatureId | null {
  for (const feature of FEATURE_CATALOG) {
    if (feature.permissionPages.includes(pageId)) {
      return feature.id;
    }
  }
  return null;
}
