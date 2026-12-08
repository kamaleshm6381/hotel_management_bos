export type InstallationControlBadgeStatus =
  | "Enabled"
  | "Disabled"
  | "Prototype";

export interface SuperAdminNavItem {
  label: string;
  href: string;
  description: string;
  badge?: string;
}

export const SUPER_ADMIN_NAV_ITEMS: SuperAdminNavItem[] = [
  {
    label: "Dashboard",
    href: "/super-admin",
    description: "Installation overview & global controls",
  },
  {
    label: "User Management",
    href: "/super-admin/users",
    description: "Staff accounts in this installation",
  },
  {
    label: "Role Management",
    href: "/super-admin/roles",
    description: "Custom roles & permissions",
  },
  {
    label: "Feature Controls",
    href: "/super-admin/features",
    description: "Module & export availability for this installation",
  },
  {
    label: "Usage Limits",
    href: "/super-admin/limits",
    description: "User & custom role limits for this installation",
  },
  {
    label: "Settings",
    href: "/super-admin/settings",
    description: "Installation configuration & defaults",
  },
];

export const MOCK_INSTALLATION_SUMMARY = {
  installationStatus: "Active",
  staffUsers: 12,
  activeUsers: 10,
  inactiveUsers: 2,
  availableModules: 6,
  totalModules: 6,
  deploymentMode: "Single-Restaurant Instance",
} as const;

export interface QuickInstallationControlItem {
  id: string;
  label: string;
  value: string;
  description: string;
  status: InstallationControlBadgeStatus;
}

export const MOCK_QUICK_INSTALLATION_CONTROLS: QuickInstallationControlItem[] = [
  {
    id: "max-users",
    label: "Maximum Users / Installation",
    value: "25 Users",
    description: "Staff account limit for this restaurant installation",
    status: "Prototype",
  },
  {
    id: "max-roles",
    label: "Maximum Custom Roles",
    value: "8 Roles",
    description: "Custom role ceiling for this installation",
    status: "Prototype",
  },
  {
    id: "feature-availability",
    label: "Installation Feature Availability",
    value: "6 / 6 Active",
    description: "Master toggle control for core POS modules",
    status: "Enabled",
  },
  {
    id: "export-availability",
    label: "Report Export Availability",
    value: "CSV & PDF",
    description: "Master override for financial & bill exports",
    status: "Enabled",
  },
];

export interface InstallationControlRow {
  id: string;
  label: string;
  detail: string;
  status: InstallationControlBadgeStatus;
}

export interface InstallationControlCategory {
  id: string;
  title: string;
  description: string;
  items: InstallationControlRow[];
}

export const MOCK_INSTALLATION_CONTROLS: InstallationControlCategory[] = [
  {
    id: "user-limits",
    title: "User Limits",
    description: "Staff seat and custom role limits for this installation.",
    items: [
      {
        id: "limit-users",
        label: "Maximum users per installation",
        detail: "25 staff accounts (demo default)",
        status: "Prototype",
      },
      {
        id: "limit-roles",
        label: "Maximum custom roles per installation",
        detail: "8 custom role definitions (demo default)",
        status: "Prototype",
      },
    ],
  },
  {
    id: "feature-availability",
    title: "Feature Availability",
    description: "Module & export availability for this restaurant.",
    items: [
      {
        id: "feat-pos",
        label: "Billing / POS",
        detail: "Counter terminal, cart & checkout",
        status: "Enabled",
      },
      {
        id: "feat-menu",
        label: "Menu Management",
        detail: "Categories, dishes & pricing",
        status: "Enabled",
      },
      {
        id: "feat-inventory",
        label: "Inventory",
        detail: "Ingredients & stock movement tracking",
        status: "Enabled",
      },
      {
        id: "feat-reports",
        label: "Reports",
        detail: "Sales, item & payment analytics",
        status: "Enabled",
      },
      {
        id: "feat-csv",
        label: "CSV Export",
        detail: "Spreadsheet export for reports & bills",
        status: "Enabled",
      },
      {
        id: "feat-pdf",
        label: "PDF Export",
        detail: "Formatted PDF report & invoice export",
        status: "Disabled",
      },
    ],
  },
  {
    id: "installation-controls",
    title: "Installation Controls",
    description: "Master overrides for installation access and feature locks.",
    items: [
      {
        id: "ctrl-installation-status",
        label: "Installation status",
        detail: "Enable or pause this restaurant installation",
        status: "Prototype",
      },
      {
        id: "ctrl-feature-access",
        label: "Feature access status",
        detail: "Super Admin restrictions override owner settings",
        status: "Enabled",
      },
    ],
  },
];
