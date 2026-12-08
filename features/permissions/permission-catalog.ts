export type PermissionAction =
  | "view"
  | "create"
  | "edit"
  | "adjust"
  | "delete"
  | "print"
  | "cancel"
  | "export"
  | "deactivate";

export interface PagePermission {
  pageId: string;
  module: string;
  label: string;
  route: string;
  exact?: boolean;
  actions: PermissionAction[];
}

export interface RolePermission {
  pageId: string;
  actions: PermissionAction[];
}

export const PERMISSION_ACTION_LABELS: Record<PermissionAction, string> = {
  view: "View",
  create: "Create",
  edit: "Edit",
  adjust: "Adjust",
  delete: "Delete",
  print: "Print",
  cancel: "Cancel",
  export: "Export",
  deactivate: "Deactivate",
};

export const PERMISSION_ACTION_COLUMNS: PermissionAction[] = [
  "view",
  "create",
  "edit",
  "adjust",
  "delete",
  "print",
  "cancel",
  "export",
  "deactivate",
];

/**
 * Centralized permission catalog derived directly from the real routes
 * and operations in EveryKadai Restaurant Billing & ERP.
 */
export const PERMISSION_CATALOG: PagePermission[] = [
  {
    pageId: "overview",
    module: "Operations",
    label: "Billing Overview",
    route: "/overview",
    actions: ["view"],
  },
  {
    pageId: "billing",
    module: "Operations",
    label: "Billing Counter (POS)",
    route: "/pos",
    exact: true,
    actions: ["view", "create", "edit", "cancel", "print"],
  },
  {
    pageId: "history",
    module: "Operations",
    label: "Bill History",
    route: "/bills",
    actions: ["view", "print", "cancel"],
  },
  {
    pageId: "menu",
    module: "Catalog & Stock",
    label: "Menu Management",
    route: "/menu",
    actions: ["view", "create", "edit", "delete"],
  },
  {
    pageId: "inventory",
    module: "Catalog & Stock",
    label: "Inventory",
    route: "/inventory",
    actions: ["view", "create", "edit", "adjust", "delete"],
  },
  {
    pageId: "reports",
    module: "Analytics",
    label: "Reports & Analytics",
    route: "/reports",
    actions: ["view", "export", "print"],
  },
  {
    pageId: "notifications",
    module: "Administration",
    label: "Notifications",
    route: "/notifications",
    actions: ["view", "edit", "delete"],
  },
  {
    pageId: "staff",
    module: "Administration",
    label: "Staff User Management",
    route: "/users",
    actions: ["view", "create", "edit", "deactivate"],
  },
  {
    pageId: "settings",
    module: "Administration",
    label: "Settings",
    route: "/settings",
    actions: ["view", "edit"],
  },
];

export const SYSTEM_ROLE_DEFAULT_PERMISSIONS: Record<
  string,
  RolePermission[]
> = {
  "role-restaurant-owner": [
    { pageId: "overview", actions: ["view"] },
    { pageId: "billing", actions: ["view", "create", "edit", "cancel", "print"] },
    { pageId: "history", actions: ["view", "print", "cancel"] },
    { pageId: "menu", actions: ["view", "create", "edit", "delete"] },
    { pageId: "inventory", actions: ["view", "create", "edit", "adjust", "delete"] },
    { pageId: "reports", actions: ["view", "export", "print"] },
    { pageId: "notifications", actions: ["view", "edit", "delete"] },
    { pageId: "staff", actions: ["view", "create", "edit", "deactivate"] },
    { pageId: "settings", actions: ["view", "edit"] },
  ],
  "role-manager": [
    { pageId: "overview", actions: ["view"] },
    { pageId: "billing", actions: ["view", "create", "edit", "cancel", "print"] },
    { pageId: "history", actions: ["view", "print", "cancel"] },
    { pageId: "menu", actions: ["view", "create", "edit", "delete"] },
    { pageId: "inventory", actions: ["view", "create", "edit", "adjust", "delete"] },
    { pageId: "reports", actions: ["view", "export", "print"] },
    { pageId: "notifications", actions: ["view", "edit", "delete"] },
    { pageId: "settings", actions: ["view"] },
  ],
  "role-cashier": [
    { pageId: "billing", actions: ["view", "create", "edit", "print"] },
    { pageId: "history", actions: ["view", "print"] },
    { pageId: "menu", actions: ["view"] },
    { pageId: "notifications", actions: ["view"] },
    { pageId: "settings", actions: ["view"] },
  ],
  "role-accountant": [
    { pageId: "overview", actions: ["view"] },
    { pageId: "history", actions: ["view", "print"] },
    { pageId: "reports", actions: ["view", "export", "print"] },
    { pageId: "notifications", actions: ["view"] },
    { pageId: "settings", actions: ["view"] },
  ],
};

export function sanitizeRolePermissions(raw: unknown): RolePermission[] {
  if (!Array.isArray(raw)) return [];

  const catalogMap = new Map(PERMISSION_CATALOG.map((p) => [p.pageId, p]));
  const result: RolePermission[] = [];
  const seenPages = new Set<string>();

  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const candidate = entry as Partial<RolePermission>;
    if (typeof candidate.pageId !== "string") continue;

    const pageDef = catalogMap.get(candidate.pageId);
    if (!pageDef || seenPages.has(pageDef.pageId)) continue;

    const allowedActions = new Set<PermissionAction>(pageDef.actions);
    const validActions = Array.isArray(candidate.actions)
      ? Array.from(
          new Set(
            candidate.actions.filter(
              (a): a is PermissionAction =>
                typeof a === "string" && allowedActions.has(a as PermissionAction)
            )
          )
        )
      : [];

    if (validActions.length > 0) {
      seenPages.add(pageDef.pageId);
      result.push({ pageId: pageDef.pageId, actions: validActions });
    }
  }

  return result;
}
