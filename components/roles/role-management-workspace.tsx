"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Edit3,
  Gauge,
  KeyRound,
  Loader2,
  Lock,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  ShieldPlus,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/common/confirm-action";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { RoleFormDialog } from "@/components/roles/role-form-dialog";
import { RolePermissionsDialog } from "@/components/roles/role-permissions-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { RoleRecord } from "@/features/roles/role-management.types";
import { DEFAULT_MAX_CUSTOM_ROLES } from "@/features/users/user-storage";
import { cn } from "@/lib/utils";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { useUserManagementStore } from "@/stores/user-management.store";

function formatPermissionSummary(role: RoleRecord): {
  pagesCount: number;
  actionsCount: number;
} {
  const perms = role.permissions ?? [];
  const actionsCount = perms.reduce((sum, p) => sum + p.actions.length, 0);
  return { pagesCount: perms.length, actionsCount };
}

export function RoleManagementWorkspace() {
  const roles = useRoleManagementStore((s) => s.roles);
  const maxCustomRolesLimit = useRoleManagementStore(
    (s) => s.maxCustomRolesLimit
  );
  const rolesLoaded = useRoleManagementStore((s) => s.loaded);
  const loadRoles = useRoleManagementStore((s) => s.loadRoles);
  const deleteCustomRole = useRoleManagementStore((s) => s.deleteCustomRole);
  const updateMaxCustomRolesLimit = useRoleManagementStore(
    (s) => s.updateMaxCustomRolesLimit
  );

  const users = useUserManagementStore((s) => s.users);
  const usersLoaded = useUserManagementStore((s) => s.loaded);
  const loadUsers = useUserManagementStore((s) => s.loadUsers);

  const [searchQuery, setSearchQuery] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRole, setEditingRole] = useState<RoleRecord | null>(null);
  const [deletingRole, setDeletingRole] = useState<RoleRecord | null>(null);
  const [permissionsRole, setPermissionsRole] = useState<RoleRecord | null>(
    null
  );
  const [limitDraft, setLimitDraft] = useState<string | null>(null);

  useEffect(() => {
    if (!rolesLoaded) {
      loadRoles();
    }
    if (!usersLoaded) {
      loadUsers();
    }
  }, [rolesLoaded, loadRoles, usersLoaded, loadUsers]);

  const systemRoles = useMemo(
    () => roles.filter((r) => r.isSystem),
    [roles]
  );
  const customRoles = useMemo(
    () => roles.filter((r) => !r.isSystem),
    [roles]
  );
  const availableSlots = Math.max(0, maxCustomRolesLimit - customRoles.length);
  const isLimitReached =
    rolesLoaded && customRoles.length >= maxCustomRolesLimit;
  const usagePercent =
    maxCustomRolesLimit > 0
      ? Math.min(
          100,
          Math.round((customRoles.length / maxCustomRolesLimit) * 100)
        )
      : 0;

  const assignedCountByRoleId = useMemo(() => {
    const map = new Map<string, number>();
    for (const u of users) {
      map.set(u.roleId, (map.get(u.roleId) ?? 0) + 1);
    }
    return map;
  }, [users]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSystemRoles = useMemo(() => {
    if (!normalizedQuery) return systemRoles;
    return systemRoles.filter(
      (r) =>
        r.name.toLowerCase().includes(normalizedQuery) ||
        r.description.toLowerCase().includes(normalizedQuery)
    );
  }, [systemRoles, normalizedQuery]);

  const filteredCustomRoles = useMemo(() => {
    if (!normalizedQuery) return customRoles;
    return customRoles.filter(
      (r) =>
        r.name.toLowerCase().includes(normalizedQuery) ||
        r.description.toLowerCase().includes(normalizedQuery)
    );
  }, [customRoles, normalizedQuery]);

  const displayedLimit = limitDraft ?? String(maxCustomRolesLimit);
  const parsedDraftLimit = Number(displayedLimit);
  const isDraftBelowCurrent =
    Number.isInteger(parsedDraftLimit) &&
    parsedDraftLimit >= 1 &&
    parsedDraftLimit < customRoles.length;

  const handleOpenCreate = () => {
    if (isLimitReached) {
      toast.error("Custom role limit reached", {
        description: `This installation is limited to ${maxCustomRolesLimit} custom roles.`,
      });
      return;
    }
    setEditingRole(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (role: RoleRecord) => {
    if (role.isSystem) {
      toast.info("Protected system roles cannot be edited.");
      return;
    }
    setEditingRole(role);
    setDialogOpen(true);
  };

  const handleRequestDelete = (role: RoleRecord) => {
    if (role.isSystem) {
      toast.error("Protected system roles cannot be deleted.");
      return;
    }
    const assignedCount = assignedCountByRoleId.get(role.id) ?? 0;
    if (assignedCount > 0) {
      toast.error("Role is currently assigned", {
        description: `Cannot delete "${role.name}" because it is assigned to ${assignedCount} staff ${assignedCount === 1 ? "user" : "users"}. Reassign those users first.`,
      });
      return;
    }
    setDeletingRole(role);
  };

  const handleConfirmDelete = () => {
    if (!deletingRole) return;
    const result = deleteCustomRole(deletingRole.id);
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    setDeletingRole(null);
  };

  const handleSaveLimit = () => {
    const parsed = Number(displayedLimit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      toast.error("Maximum custom roles limit must be a positive whole number.");
      return;
    }
    const result = updateMaxCustomRolesLimit(parsed);
    if (result.success) {
      setLimitDraft(null);
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const handleRestoreDefaultLimit = () => {
    const result = updateMaxCustomRolesLimit(DEFAULT_MAX_CUSTOM_ROLES);
    if (result.success) {
      setLimitDraft(null);
      toast.success(
        `Maximum custom roles restored to default (${DEFAULT_MAX_CUSTOM_ROLES}).`
      );
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <PageHeader
        title="Role Management"
        description="Manage system and custom roles and control staff permissions."
        icon={<Shield size={20} />}
        badge={
          <Badge
            variant={isLimitReached ? "warning" : "brand"}
            className="financial-value"
          >
            {customRoles.length} / {maxCustomRolesLimit} Custom Used
          </Badge>
        }
        actions={
          <Button
            type="button"
            onClick={handleOpenCreate}
            disabled={isLimitReached}
            className="gap-1.5"
          >
            <ShieldPlus size={15} />
            <span>Create Role</span>
          </Button>
        }
      />

      {/* Four Live Summary Cards */}
      <section aria-label="Role Summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Roles"
            value={roles.length}
            subtitle="System and custom roles combined"
            icon={Shield}
            tone="brand"
          />
          <StatCard
            title="System Roles"
            value={systemRoles.length}
            subtitle="Built-in protected roles"
            icon={ShieldCheck}
            tone="info"
          />
          <StatCard
            title="Custom Roles"
            value={customRoles.length}
            subtitle="Custom roles created for this installation"
            icon={ShieldPlus}
            tone="success"
          />
          <StatCard
            title="Available Role Slots"
            value={availableSlots}
            subtitle={`Limit: ${maxCustomRolesLimit} custom roles`}
            icon={Gauge}
            tone={isLimitReached ? "warning" : "neutral"}
          />
        </div>
      </section>

      {/* Custom Role Capacity */}
      <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
        <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              <Gauge size={16} />
            </div>
            <div>
              <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                Custom Role Capacity
              </CardTitle>
              <p className="text-xs text-[var(--sa-text-secondary)]">
                Only custom roles count toward this limit. System roles and
                Super Admin are excluded.
              </p>
            </div>
          </div>
          <Badge
            variant={isLimitReached ? "warning" : "outline"}
            className="financial-value self-start sm:self-auto"
          >
            {customRoles.length} / {maxCustomRolesLimit} Used · {availableSlots}{" "}
            Remaining
          </Badge>
        </CardHeader>

        <CardContent className="space-y-4 pt-4">
          {/* Horizontal Usage Progress Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--sa-text-secondary)]">
                Custom role allocation
              </span>
              <span className="font-semibold financial-value text-[var(--sa-text-primary)]">
                {usagePercent}% ({customRoles.length} of {maxCustomRolesLimit})
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#252A30]">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-200 motion-reduce:transition-none",
                  usagePercent >= 100
                    ? "bg-amber-500"
                    : usagePercent >= 80
                      ? "bg-[#A11D20]"
                      : "bg-emerald-600"
                )}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>

          {isDraftBelowCurrent && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
            >
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                Setting the limit to {parsedDraftLimit} (below{" "}
                {customRoles.length} existing custom roles) will not delete
                existing roles, but will prevent creating new ones.
              </span>
            </div>
          )}

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-[var(--sa-text-secondary)]">
              Lowering the limit below {customRoles.length} preserves existing
              custom roles and blocks new creations until capacity is available.
            </p>
            <div className="flex flex-wrap shrink-0 items-center gap-2">
              <Input
                type="number"
                min={1}
                step={1}
                aria-label="Maximum custom roles limit"
                value={displayedLimit}
                onChange={(e) => setLimitDraft(e.target.value)}
                className="h-9 w-24 financial-value"
              />
              <Button
                type="button"
                size="sm"
                onClick={handleSaveLimit}
                className="h-9 font-semibold"
              >
                Save Limit
              </Button>
              {maxCustomRolesLimit !== DEFAULT_MAX_CUSTOM_ROLES && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRestoreDefaultLimit}
                  className="h-9 gap-1 text-xs"
                >
                  <RotateCcw size={13} />
                  <span>Restore Default</span>
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Limit Reached Banner */}
      {isLimitReached && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Custom Role Limit Reached</p>
            <p className="mt-0.5">
              This installation currently has {customRoles.length} of{" "}
              {maxCustomRolesLimit} allowed custom roles. Increase the limit
              above or delete an unused custom role to create a new one.
            </p>
          </div>
        </div>
      )}

      {/* Search Filter Bar */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-[var(--sa-text-secondary)]">
          Custom roles created here appear immediately in User Management.
        </p>
        <div className="flex items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search system or custom roles..."
              aria-label="Search roles"
              className="h-9 pl-8 text-xs"
            />
          </div>
          {normalizedQuery && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setSearchQuery("")}
              className="h-9 gap-1 text-xs"
            >
              <X size={13} />
              <span>Clear</span>
            </Button>
          )}
        </div>
      </div>

      {/* Section A — System Roles */}
      <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
        <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400">
              <ShieldCheck size={16} />
            </div>
            <div>
              <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                System Roles
              </CardTitle>
              <p className="text-xs text-[var(--sa-text-secondary)]">
                Built-in protected roles for this restaurant installation.
              </p>
            </div>
          </div>
          <Badge variant="info" className="financial-value self-start sm:self-auto">
            {filteredSystemRoles.length} Built-In
          </Badge>
        </CardHeader>

        <CardContent className="p-0">
          {!rolesLoaded ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-[var(--sa-text-secondary)]">
              <Loader2 size={16} className="animate-spin text-[#A11D20]" />
              <span>Loading system roles...</span>
            </div>
          ) : filteredSystemRoles.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-[var(--sa-text-secondary)]">
              No system roles match &ldquo;{searchQuery.trim()}&rdquo;.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-[var(--sa-border)] bg-slate-50/90 hover:bg-slate-50/90 dark:bg-[#141619] dark:hover:bg-[#141619]">
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Role Name
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Description
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Type
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Assigned Users
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Permissions
                    </TableHead>
                    <TableHead className="px-4 py-3 text-right text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSystemRoles.map((role) => {
                    const assignedCount = assignedCountByRoleId.get(role.id) ?? 0;
                    const { pagesCount, actionsCount } =
                      formatPermissionSummary(role);
                    return (
                      <TableRow
                        key={role.id}
                        className="min-h-[58px] border-b border-[var(--sa-border)] transition-colors duration-150 hover:bg-slate-50/75 motion-reduce:transition-none dark:hover:bg-[#252A30]/60"
                      >
                        <TableCell className="px-4 py-3 text-[13.5px] font-semibold text-[var(--sa-text-primary)]">
                          {role.name}
                        </TableCell>
                        <TableCell className="max-w-sm px-4 py-3 text-[13px] text-[var(--sa-text-secondary)]">
                          <span className="line-clamp-2">
                            {role.description || "—"}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <Badge variant="info">System</Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] font-medium financial-value text-[var(--sa-text-primary)]">
                          {assignedCount}{" "}
                          {assignedCount === 1 ? "user" : "users"}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] financial-value text-[var(--sa-text-secondary)]">
                          {actionsCount === 0 ? (
                            <span className="text-slate-400 dark:text-slate-500">
                              No permissions
                            </span>
                          ) : (
                            <span>
                              {pagesCount} pages · {actionsCount} actions
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setPermissionsRole(role)}
                              className="h-8 gap-1.5 text-xs"
                            >
                              <KeyRound size={13} />
                              <span>Manage Permissions</span>
                            </Button>
                            <span className="inline-flex items-center gap-1 rounded-md border border-[var(--sa-border)] bg-slate-50 px-2 py-1 text-[11px] font-medium text-[var(--sa-text-secondary)] dark:bg-[#141619]">
                              <Lock size={11} />
                              <span>Protected</span>
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Section B — Custom Roles */}
      <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
        <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              <ShieldPlus size={16} />
            </div>
            <div>
              <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                Custom Roles
              </CardTitle>
              <p className="text-xs text-[var(--sa-text-secondary)]">
                Installation-specific roles created for tailored staff access.
              </p>
            </div>
          </div>
          <Badge
            variant="brand"
            className="financial-value self-start sm:self-auto"
          >
            {filteredCustomRoles.length} Custom
          </Badge>
        </CardHeader>

        <CardContent className="p-0">
          {!rolesLoaded ? (
            <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--sa-text-secondary)]">
              <Loader2 size={16} className="animate-spin text-[#A11D20]" />
              <span>Loading custom roles...</span>
            </div>
          ) : filteredCustomRoles.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--sa-border)] bg-slate-50 text-slate-400 dark:bg-[#141619]">
                <ShieldPlus size={20} />
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--sa-text-primary)]">
                {customRoles.length === 0
                  ? "No custom roles created yet"
                  : "No matching custom roles found"}
              </p>
              <p className="mt-1 max-w-sm text-xs text-[var(--sa-text-secondary)]">
                {customRoles.length === 0
                  ? 'Click "Create Role" to define a custom role with tailored page and action permissions.'
                  : "Try adjusting your search query."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-[var(--sa-border)] bg-slate-50/90 hover:bg-slate-50/90 dark:bg-[#141619] dark:hover:bg-[#141619]">
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Role Name
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Description
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Type
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Assigned Users
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Permissions
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Created Date
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Updated Date
                    </TableHead>
                    <TableHead className="px-4 py-3 text-right text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCustomRoles.map((role) => {
                    const assignedCount = assignedCountByRoleId.get(role.id) ?? 0;
                    const { pagesCount, actionsCount } =
                      formatPermissionSummary(role);
                    return (
                      <TableRow
                        key={role.id}
                        className="min-h-[58px] border-b border-[var(--sa-border)] transition-colors duration-150 hover:bg-slate-50/75 motion-reduce:transition-none dark:hover:bg-[#252A30]/60"
                      >
                        <TableCell className="px-4 py-3 text-[13.5px] font-semibold text-[var(--sa-text-primary)]">
                          {role.name}
                        </TableCell>
                        <TableCell className="max-w-xs px-4 py-3 text-[13px] text-[var(--sa-text-secondary)]">
                          <span className="line-clamp-2">
                            {role.description || "—"}
                          </span>
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <Badge variant="brand">Custom</Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] font-medium financial-value text-[var(--sa-text-primary)]">
                          {assignedCount}{" "}
                          {assignedCount === 1 ? "user" : "users"}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] financial-value text-[var(--sa-text-secondary)]">
                          {actionsCount === 0 ? (
                            <span className="text-slate-400 dark:text-slate-500">
                              No permissions
                            </span>
                          ) : (
                            <span>
                              {pagesCount} pages · {actionsCount} actions
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] financial-value text-[var(--sa-text-secondary)]">
                          {new Date(role.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] financial-value text-[var(--sa-text-secondary)]">
                          {new Date(role.updatedAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => setPermissionsRole(role)}
                              className="h-8 gap-1 text-xs"
                            >
                              <KeyRound size={13} />
                              <span>Permissions</span>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleOpenEdit(role)}
                              className="h-8 gap-1 text-xs"
                            >
                              <Edit3 size={13} />
                              <span>Edit</span>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => handleRequestDelete(role)}
                              title={
                                assignedCount > 0
                                  ? `Assigned to ${assignedCount} staff user(s)`
                                  : "Delete custom role"
                              }
                              className="h-8 gap-1 border-red-200 text-xs text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/40"
                            >
                              <Trash2 size={13} />
                              <span>Delete</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <RoleFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingRole={editingRole}
        onManagePermissions={(role) => setPermissionsRole(role)}
      />

      <RolePermissionsDialog
        open={permissionsRole !== null}
        onOpenChange={(open) => {
          if (!open) setPermissionsRole(null);
        }}
        role={permissionsRole}
      />

      <ConfirmAction
        open={deletingRole !== null}
        onOpenChange={(open) => {
          if (!open) setDeletingRole(null);
        }}
        title="Delete Custom Role?"
        description={
          deletingRole
            ? `Permanently delete the custom role "${deletingRole.name}"? This action cannot be undone.`
            : ""
        }
        confirmText="Delete Role"
        destructive
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
