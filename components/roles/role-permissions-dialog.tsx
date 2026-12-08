"use client";

import { useMemo, useState } from "react";
import {
  BarChart3,
  CheckSquare,
  ChevronDown,
  ChevronRight,
  ChevronsDownUp,
  ChevronsUpDown,
  LayoutGrid,
  Package,
  RotateCcw,
  Save,
  ShieldCheck,
  Square,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/common/confirm-action";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  PERMISSION_ACTION_LABELS,
  PERMISSION_CATALOG,
  type PagePermission,
  type PermissionAction,
  type RolePermission,
} from "@/features/permissions/permission-catalog";
import type { RoleRecord } from "@/features/roles/role-management.types";
import { cn } from "@/lib/utils";
import { useRoleManagementStore } from "@/stores/role-management.store";

interface RolePermissionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role: RoleRecord | null;
}

const MODULE_ICON_MAP: Record<
  string,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  Operations: LayoutGrid,
  "Catalog & Stock": Package,
  Analytics: BarChart3,
  Administration: ShieldCheck,
};

function toPermissionMap(
  permissions: RolePermission[]
): Record<string, Set<PermissionAction>> {
  const map: Record<string, Set<PermissionAction>> = {};
  for (const entry of permissions) {
    map[entry.pageId] = new Set(entry.actions);
  }
  return map;
}

function toPermissionArray(
  map: Record<string, Set<PermissionAction>>
): RolePermission[] {
  const result: RolePermission[] = [];
  for (const page of PERMISSION_CATALOG) {
    const actions = map[page.pageId];
    if (actions && actions.size > 0) {
      result.push({
        pageId: page.pageId,
        actions: page.actions.filter((a) => actions.has(a)),
      });
    }
  }
  return result;
}

function serializePermissions(permissions: RolePermission[]): string {
  return JSON.stringify(
    permissions
      .map((p) => ({ pageId: p.pageId, actions: [...p.actions].sort() }))
      .sort((a, b) => a.pageId.localeCompare(b.pageId))
  );
}

export function RolePermissionsDialog({
  open,
  onOpenChange,
  role,
}: RolePermissionsDialogProps) {
  const updateRolePermissions = useRoleManagementStore(
    (s) => s.updateRolePermissions
  );
  const resetRolePermissions = useRoleManagementStore(
    (s) => s.resetRolePermissions
  );

  const [draftOverride, setDraftOverride] = useState<{
    roleId: string;
    map: Record<string, Set<PermissionAction>>;
  } | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const groupedModules = useMemo(() => {
    const groups = new Map<string, PagePermission[]>();
    for (const page of PERMISSION_CATALOG) {
      const list = groups.get(page.module) ?? [];
      list.push(page);
      groups.set(page.module, list);
    }
    return Array.from(groups.entries());
  }, []);

  const [collapsedModules, setCollapsedModules] = useState<
    Record<string, boolean>
  >({});

  const draftMap = useMemo(() => {
    if (!role) return {};
    if (draftOverride && draftOverride.roleId === role.id) {
      return draftOverride.map;
    }
    return toPermissionMap(role.permissions ?? []);
  }, [role, draftOverride]);

  const setDraftMapForRole = (
    updater:
      | Record<string, Set<PermissionAction>>
      | ((
          prev: Record<string, Set<PermissionAction>>
        ) => Record<string, Set<PermissionAction>>)
  ) => {
    if (!role) return;
    setDraftOverride((prev) => {
      const base =
        prev && prev.roleId === role.id
          ? prev.map
          : toPermissionMap(role.permissions ?? []);
      const nextMap = typeof updater === "function" ? updater(base) : updater;
      return { roleId: role.id, map: nextMap };
    });
  };

  const draftArray = useMemo(() => toPermissionArray(draftMap), [draftMap]);
  const hasUnsavedChanges = useMemo(() => {
    if (!role) return false;
    return (
      serializePermissions(draftArray) !==
      serializePermissions(role.permissions ?? [])
    );
  }, [draftArray, role]);

  const totalAvailableCount = useMemo(
    () => PERMISSION_CATALOG.reduce((sum, p) => sum + p.actions.length, 0),
    []
  );
  const totalSelectedCount = useMemo(
    () => draftArray.reduce((sum, p) => sum + p.actions.length, 0),
    [draftArray]
  );

  const allCollapsed = useMemo(
    () => groupedModules.every(([moduleName]) => collapsedModules[moduleName]),
    [groupedModules, collapsedModules]
  );

  const toggleModuleCollapse = (moduleName: string) => {
    setCollapsedModules((prev) => ({
      ...prev,
      [moduleName]: !prev[moduleName],
    }));
  };

  const handleToggleExpandAll = () => {
    if (allCollapsed) {
      setCollapsedModules({});
    } else {
      const next: Record<string, boolean> = {};
      for (const [moduleName] of groupedModules) {
        next[moduleName] = true;
      }
      setCollapsedModules(next);
    }
  };

  const toggleAction = (pageId: string, action: PermissionAction) => {
    setDraftMapForRole((prev) => {
      const next = { ...prev };
      const current = new Set(next[pageId] ?? []);
      if (current.has(action)) {
        current.delete(action);
      } else {
        current.add(action);
        // Granting any non-view action automatically implies view access to that page
        if (action !== "view") {
          current.add("view");
        }
      }
      next[pageId] = current;
      return next;
    });
  };

  const handleSelectAll = () => {
    const next: Record<string, Set<PermissionAction>> = {};
    for (const page of PERMISSION_CATALOG) {
      next[page.pageId] = new Set(page.actions);
    }
    setDraftMapForRole(next);
  };

  const handleClearAll = () => {
    setDraftMapForRole({});
  };

  const handleConfirmReset = () => {
    if (!role) return;
    const result = resetRolePermissions(role.id);
    if (result.success && result.role) {
      setDraftOverride(null);
      toast.info(result.message);
    } else {
      toast.error(result.message);
    }
    setConfirmResetOpen(false);
  };

  const handleSave = () => {
    if (!role) return;
    const result = updateRolePermissions(role.id, draftArray);
    if (result.success) {
      setDraftOverride(null);
      toast.success(result.message);
      onOpenChange(false);
    } else {
      toast.error(result.message);
    }
  };

  const handleDialogOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setDraftOverride(null);
    }
    onOpenChange(nextOpen);
  };

  if (!role) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={handleDialogOpenChange}>
        <DialogContent className="flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="border-b border-[var(--sa-border)] px-5 py-4">
            <div className="flex flex-col gap-3 pr-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <DialogTitle className="flex flex-wrap items-center gap-2 text-base font-semibold text-[var(--sa-text-primary)] sm:text-lg">
                    <span>Manage Permissions: {role.name}</span>
                    <Badge variant={role.isSystem ? "info" : "brand"}>
                      {role.type}
                    </Badge>
                    <Badge variant="outline" className="financial-value">
                      {totalSelectedCount} / {totalAvailableCount} Selected
                    </Badge>
                    {hasUnsavedChanges && (
                      <Badge variant="warning">Unsaved Changes</Badge>
                    )}
                  </DialogTitle>
                  <DialogDescription className="mt-0.5 text-xs text-[var(--sa-text-secondary)]">
                    Configure page access and action-level permissions grouped by
                    module.
                  </DialogDescription>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleToggleExpandAll}
                  className="h-8 gap-1 text-xs"
                >
                  {allCollapsed ? (
                    <>
                      <ChevronsUpDown size={13} />
                      <span>Expand All</span>
                    </>
                  ) : (
                    <>
                      <ChevronsDownUp size={13} />
                      <span>Collapse All</span>
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAll}
                  className="h-8 gap-1 text-xs"
                >
                  <CheckSquare size={13} />
                  <span>Select All</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearAll}
                  className="h-8 gap-1 text-xs"
                >
                  <Square size={13} />
                  <span>Clear All</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setConfirmResetOpen(true)}
                  className="h-8 gap-1 text-xs"
                >
                  <RotateCcw size={13} />
                  <span>Reset</span>
                </Button>
              </div>
            </div>
          </DialogHeader>

          {/* Scrollable Expandable Permission Groups */}
          <div className="erp-scroll min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
            {groupedModules.map(([moduleName, pages]) => {
              const ModuleIcon = MODULE_ICON_MAP[moduleName] ?? ShieldCheck;
              const isCollapsed = Boolean(collapsedModules[moduleName]);
              const groupTotal = pages.reduce(
                (sum, p) => sum + p.actions.length,
                0
              );
              const groupSelected = pages.reduce((sum, p) => {
                const selected = draftMap[p.pageId];
                if (!selected) return sum;
                return (
                  sum + p.actions.filter((action) => selected.has(action)).length
                );
              }, 0);

              return (
                <div
                  key={moduleName}
                  className="overflow-hidden rounded-xl border border-[var(--sa-border)] bg-[var(--sa-surface-card)]"
                >
                  {/* Group Header */}
                  <button
                    type="button"
                    onClick={() => toggleModuleCollapse(moduleName)}
                    aria-expanded={!isCollapsed}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 bg-slate-50/80 px-4 py-3 text-left transition-colors duration-150 hover:bg-slate-100/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:bg-[#141619] dark:hover:bg-[#1E2226]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {isCollapsed ? (
                        <ChevronRight
                          size={16}
                          className="shrink-0 text-[var(--sa-text-secondary)]"
                        />
                      ) : (
                        <ChevronDown
                          size={16}
                          className="shrink-0 text-[var(--sa-text-secondary)]"
                        />
                      )}
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                        <ModuleIcon size={14} />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--sa-text-primary)]">
                          {moduleName}
                        </p>
                        <p className="text-[11px] text-[var(--sa-text-secondary)]">
                          {pages.length}{" "}
                          {pages.length === 1 ? "page" : "pages"}
                        </p>
                      </div>
                    </div>

                    <Badge
                      variant={groupSelected > 0 ? "brand" : "outline"}
                      className="financial-value shrink-0"
                    >
                      {groupSelected} / {groupTotal} enabled
                    </Badge>
                  </button>

                  {/* Group Pages */}
                  {!isCollapsed && (
                    <div className="divide-y divide-[var(--sa-border)]">
                      {pages.map((page) => {
                        const selected =
                          draftMap[page.pageId] ?? new Set<PermissionAction>();
                        const hasView = page.actions.includes("view");
                        const viewChecked = selected.has("view");
                        const otherActions = page.actions.filter(
                          (a) => a !== "view"
                        );

                        return (
                          <div
                            key={page.pageId}
                            className="flex flex-col gap-3 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between"
                          >
                            {/* Page Label & Route */}
                            <div className="min-w-0 lg:w-64 lg:shrink-0">
                              <p className="text-[13.5px] font-semibold text-[var(--sa-text-primary)]">
                                {page.label}
                              </p>
                              <p className="text-[11px] text-[var(--sa-text-secondary)]">
                                {page.route}
                              </p>
                            </div>

                            {/* Page Access + Action Permissions */}
                            <div className="flex flex-1 flex-wrap items-center gap-2">
                              {hasView && (
                                <label
                                  className={cn(
                                    "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 motion-reduce:transition-none",
                                    viewChecked
                                      ? "border-[#A11D20]/40 bg-red-50 text-[#A11D20] dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300"
                                      : "border-[var(--sa-border)] bg-slate-50/70 text-[var(--sa-text-secondary)] hover:bg-slate-100 dark:bg-[#141619] dark:hover:bg-[#252A30]"
                                  )}
                                >
                                  <input
                                    type="checkbox"
                                    checked={viewChecked}
                                    onChange={() =>
                                      toggleAction(page.pageId, "view")
                                    }
                                    aria-label={`${page.label} — Page Access`}
                                    className="size-3.5 cursor-pointer accent-[#A11D20]"
                                  />
                                  <span>Page Access</span>
                                </label>
                              )}

                              {otherActions.map((action) => {
                                const checked = selected.has(action);
                                return (
                                  <label
                                    key={action}
                                    className={cn(
                                      "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors duration-150 motion-reduce:transition-none",
                                      checked
                                        ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
                                        : "border-[var(--sa-border)] bg-[var(--sa-surface-card)] text-[var(--sa-text-secondary)] hover:bg-slate-50 dark:hover:bg-[#252A30]"
                                    )}
                                  >
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        toggleAction(page.pageId, action)
                                      }
                                      aria-label={`${page.label} — ${PERMISSION_ACTION_LABELS[action]}`}
                                      className="size-3.5 cursor-pointer accent-[#A11D20]"
                                    />
                                    <span>
                                      {PERMISSION_ACTION_LABELS[action]}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <DialogFooter className="border-t border-[var(--sa-border)] px-5 py-3.5">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleSave} className="gap-1.5">
              <Save size={14} />
              <span>Save Changes</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmAction
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset Role Permissions?"
        description={
          role.isSystem
            ? `Reset "${role.name}" permissions back to the built-in system defaults?`
            : `Clear all assigned permissions for custom role "${role.name}"?`
        }
        confirmText="Reset Permissions"
        destructive={!role.isSystem}
        onConfirm={handleConfirmReset}
      />
    </>
  );
}
