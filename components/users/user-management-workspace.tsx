"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Gauge,
  Loader2,
  Power,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/common/confirm-action";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { UserFormDialog } from "@/components/users/user-form-dialog";
import type { StaffUserView } from "@/features/users/user-management.types";
import { DEFAULT_MAX_STAFF_USERS } from "@/features/users/user-storage";
import { usePermission } from "@/hooks/use-permission";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth.store";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { useUserManagementStore } from "@/stores/user-management.store";

interface UserManagementWorkspaceProps {
  canConfigureLimit?: boolean;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return `${parts[0].charAt(0)}${parts[parts.length - 1].charAt(0)}`.toUpperCase();
}

export function UserManagementWorkspace({
  canConfigureLimit = false,
}: UserManagementWorkspaceProps) {
  const activeAuthUser = useAuthStore((s) => s.user);
  const canCreateStaff = usePermission("staff.create");
  const canEditStaff = usePermission("staff.edit");
  const canDeactivateStaff = usePermission("staff.deactivate");
  const canDeleteStaff = activeAuthUser?.accountType === "super_admin";

  const users = useUserManagementStore((s) => s.users);
  const maxUsersLimit = useUserManagementStore((s) => s.maxUsersLimit);
  const loaded = useUserManagementStore((s) => s.loaded);
  const loadUsers = useUserManagementStore((s) => s.loadUsers);
  const setUserStatus = useUserManagementStore((s) => s.setUserStatus);
  const deleteUser = useUserManagementStore((s) => s.deleteUser);
  const updateMaxUsersLimit = useUserManagementStore(
    (s) => s.updateMaxUsersLimit
  );

  const roles = useRoleManagementStore((s) => s.roles);
  const rolesLoaded = useRoleManagementStore((s) => s.loaded);
  const loadRoles = useRoleManagementStore((s) => s.loadRoles);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StaffUserView | null>(null);
  const [deactivatingUser, setDeactivatingUser] =
    useState<StaffUserView | null>(null);
  const [deletingUser, setDeletingUser] = useState<StaffUserView | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [limitDraft, setLimitDraft] = useState<string | null>(null);

  useEffect(() => {
    if (!loaded) {
      loadUsers();
    }
    if (!rolesLoaded) {
      loadRoles();
    }
  }, [loaded, loadUsers, rolesLoaded, loadRoles]);

  const displayedLimit = limitDraft ?? String(maxUsersLimit);
  const parsedDraftLimit = Number(displayedLimit);
  const isDraftBelowCurrent =
    Number.isInteger(parsedDraftLimit) &&
    parsedDraftLimit >= 1 &&
    parsedDraftLimit < users.length;

  const activeUsersCount = useMemo(
    () => users.filter((u) => u.status === "Active").length,
    [users]
  );
  const inactiveUsersCount = useMemo(
    () => users.filter((u) => u.status === "Inactive").length,
    [users]
  );
  const availableSlots = Math.max(0, maxUsersLimit - users.length);
  const isLimitReached = loaded && users.length >= maxUsersLimit;
  const usagePercent =
    maxUsersLimit > 0
      ? Math.min(100, Math.round((users.length / maxUsersLimit) * 100))
      : 0;

  const roleById = useMemo(() => {
    const map = new Map<string, { name: string; isSystem: boolean }>();
    for (const r of roles) {
      map.set(r.id, { name: r.name, isSystem: r.isSystem });
    }
    return map;
  }, [roles]);

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    roleFilter !== "all";

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter !== "all" && u.status !== statusFilter) return false;
      if (roleFilter !== "all" && u.roleId !== roleFilter) return false;
      if (query) {
        const matchesName = u.fullName.toLowerCase().includes(query);
        const matchesUsername = u.username.toLowerCase().includes(query);
        if (!matchesName && !matchesUsername) return false;
      }
      return true;
    });
  }, [users, searchQuery, statusFilter, roleFilter]);

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setRoleFilter("all");
  };

  const handleOpenCreate = () => {
    if (isLimitReached) {
      toast.error("Staff user limit reached", {
        description: `This installation is limited to ${maxUsersLimit} staff users.`,
      });
      return;
    }
    setEditingUser(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (user: StaffUserView) => {
    setEditingUser(user);
    setDialogOpen(true);
  };

  const handleActivateUser = (user: StaffUserView) => {
    const result = setUserStatus(user.id, "Active");
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const handleConfirmDeactivate = () => {
    if (!deactivatingUser) return;
    const result = setUserStatus(deactivatingUser.id, "Inactive");
    if (result.success) {
      toast.info(result.message);
    } else {
      toast.error(result.message);
    }
    setDeactivatingUser(null);
  };

  const handleSaveLimit = () => {
    const parsed = Number(displayedLimit);
    if (!Number.isInteger(parsed) || parsed < 1) {
      toast.error("Maximum users limit must be a positive whole number.");
      return;
    }
    const result = updateMaxUsersLimit(parsed);
    if (result.success) {
      setLimitDraft(null);
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const handleRestoreDefaultLimit = () => {
    const result = updateMaxUsersLimit(DEFAULT_MAX_STAFF_USERS);
    if (result.success) {
      setLimitDraft(null);
      toast.success(
        `Maximum staff users restored to default (${DEFAULT_MAX_STAFF_USERS}).`
      );
    } else {
      toast.error(result.message);
    }
  };

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <PageHeader
        title="User Management"
        description="Manage staff accounts, roles and access for this restaurant installation."
        icon={<Users size={20} />}
        badge={
          <Badge variant={isLimitReached ? "warning" : "brand"} className="financial-value">
            {users.length} / {maxUsersLimit} Staff Used
          </Badge>
        }
        actions={
          canCreateStaff ? (
            <Button
              type="button"
              onClick={handleOpenCreate}
              disabled={isLimitReached}
              className="gap-1.5"
            >
              <UserPlus size={15} />
              <span>Create User</span>
            </Button>
          ) : undefined
        }
      />

      {/* Four Live KPI Cards */}
      <section aria-label="Staff User Summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Staff Users"
            value={users.length}
            subtitle="Staff accounts in this installation"
            icon={Users}
            tone="brand"
          />
          <StatCard
            title="Active Users"
            value={activeUsersCount}
            subtitle="Accounts permitted to sign in"
            icon={UserCheck}
            tone="success"
          />
          <StatCard
            title="Inactive Users"
            value={inactiveUsersCount}
            subtitle="Deactivated accounts (history preserved)"
            icon={UserX}
            tone="danger"
          />
          <StatCard
            title="Available User Slots"
            value={availableSlots}
            subtitle={`Installation limit: ${maxUsersLimit} staff users`}
            icon={Gauge}
            tone={isLimitReached ? "warning" : "info"}
          />
        </div>
      </section>

      {/* Staff User Capacity (only when canConfigureLimit) */}
      {canConfigureLimit && (
        <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
          <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                <Gauge size={16} />
              </div>
              <div>
                <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                  Staff User Capacity
                </CardTitle>
                <p className="text-xs text-[var(--sa-text-secondary)]">
                  Super Admin account is excluded from this staff user limit.
                </p>
              </div>
            </div>
            <Badge variant={isLimitReached ? "warning" : "outline"} className="financial-value self-start sm:self-auto">
              {users.length} / {maxUsersLimit} Used · {availableSlots} Remaining
            </Badge>
          </CardHeader>

          <CardContent className="space-y-4 pt-4">
            {/* Horizontal Usage Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-[var(--sa-text-secondary)]">
                  Staff account allocation
                </span>
                <span className="font-semibold financial-value text-[var(--sa-text-primary)]">
                  {usagePercent}% ({users.length} of {maxUsersLimit})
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
                  Setting the limit to {parsedDraftLimit} (below {users.length}{" "}
                  existing users) will not delete existing accounts, but will
                  prevent creating new ones.
                </span>
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[var(--sa-text-secondary)]">
                Lowering the limit below {users.length} preserves existing staff
                records and blocks new creations until capacity is available.
              </p>
              <div className="flex flex-wrap shrink-0 items-center gap-2">
                <Input
                  type="number"
                  min={1}
                  step={1}
                  aria-label="Maximum staff users limit"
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
                {maxUsersLimit !== DEFAULT_MAX_STAFF_USERS && (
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
      )}

      {/* Limit Reached Banner */}
      {isLimitReached && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Staff User Limit Reached</p>
            <p className="mt-0.5">
              This installation currently has {users.length} of {maxUsersLimit}{" "}
              allowed staff accounts.{" "}
              {canConfigureLimit
                ? "Increase the limit above to add more staff users."
                : "Contact your Super Admin to increase the installation user limit."}
            </p>
          </div>
        </div>
      )}

      {/* Staff Accounts Table Card */}
      <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
        <CardHeader className="flex flex-col gap-3 border-b border-[var(--sa-border)] pb-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
              Staff Accounts
            </CardTitle>
            <p className="mt-0.5 text-xs text-[var(--sa-text-secondary)]">
              Showing{" "}
              <span className="font-semibold financial-value text-[var(--sa-text-primary)]">
                {filteredUsers.length}
              </span>{" "}
              of{" "}
              <span className="font-semibold financial-value text-[var(--sa-text-primary)]">
                {users.length}
              </span>{" "}
              staff accounts in this installation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-56">
              <Search
                size={14}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name or username..."
                aria-label="Search staff users"
                className="h-9 pl-8 text-xs"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger
                aria-label="Filter by account status"
                className="h-9 w-full text-xs sm:w-32"
              >
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Active">Active</SelectItem>
                <SelectItem value="Inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>

            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger
                aria-label="Filter by role"
                className="h-9 w-full text-xs sm:w-40"
              >
                <SelectValue placeholder="Role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Roles</SelectItem>
                {roles.map((role) => (
                  <SelectItem key={role.id} value={role.id}>
                    {role.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-9 gap-1 text-xs"
              >
                <X size={13} />
                <span>Clear</span>
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {!loaded ? (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-[var(--sa-text-secondary)]">
              <Loader2 size={16} className="animate-spin text-[#A11D20]" />
              <span>Loading staff accounts...</span>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-14 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[var(--sa-border)] bg-slate-50 text-slate-400 dark:bg-[#141619]">
                <Users size={20} />
              </div>
              <p className="mt-3 text-sm font-semibold text-[var(--sa-text-primary)]">
                {users.length === 0
                  ? "No staff accounts created yet"
                  : searchQuery.trim()
                    ? "No matching search results"
                    : "No staff accounts match the selected filters"}
              </p>
              <p className="mt-1 max-w-sm text-xs text-[var(--sa-text-secondary)]">
                {users.length === 0
                  ? 'Click "Create User" to add the first staff account for this restaurant installation.'
                  : "Try adjusting your search query, status, or role filter."}
              </p>
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleClearFilters}
                  className="mt-4 h-8 gap-1 text-xs"
                >
                  <X size={13} />
                  <span>Clear Filters</span>
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-b border-[var(--sa-border)] bg-slate-50/90 hover:bg-slate-50/90 dark:bg-[#141619] dark:hover:bg-[#141619]">
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      User
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Username
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Role
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Mobile Number
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Account Status
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Created Date
                    </TableHead>
                    <TableHead className="px-4 py-3 text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Last Login
                    </TableHead>
                    <TableHead className="px-4 py-3 text-right text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((staff) => {
                    const isSelf = activeAuthUser?.id === staff.id;
                    const resolvedRole = roleById.get(staff.roleId);
                    const roleName = resolvedRole?.name ?? staff.role;
                    const isCustomRole = resolvedRole
                      ? !resolvedRole.isSystem
                      : false;

                    return (
                      <TableRow
                        key={staff.id}
                        className="min-h-[58px] border-b border-[var(--sa-border)] transition-colors duration-150 hover:bg-slate-50/75 motion-reduce:transition-none dark:hover:bg-[#252A30]/60"
                      >
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-xs font-semibold text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                              {getInitials(staff.fullName)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[13.5px] font-semibold text-[var(--sa-text-primary)]">
                                {staff.fullName}
                              </p>
                              {isSelf && (
                                <span className="text-[11px] font-medium text-[#A11D20] dark:text-red-400">
                                  Current Session
                                </span>
                              )}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] font-medium text-[var(--sa-text-primary)]">
                          @{staff.username}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <div className="flex items-center gap-1.5">
                            <Badge variant={isCustomRole ? "brand" : "secondary"}>
                              {roleName}
                            </Badge>
                            {isCustomRole && (
                              <span className="text-[10.5px] font-medium text-[var(--sa-text-secondary)]">
                                Custom
                              </span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] financial-value text-[var(--sa-text-secondary)]">
                          {staff.mobile || "—"}
                        </TableCell>
                        <TableCell className="px-4 py-3">
                          <Badge
                            variant={
                              staff.status === "Active" ? "success" : "danger"
                            }
                          >
                            {staff.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] financial-value text-[var(--sa-text-secondary)]">
                          {new Date(staff.createdAt).toLocaleDateString()}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-[13px] financial-value text-[var(--sa-text-secondary)]">
                          {staff.lastLoginAt
                            ? new Date(staff.lastLoginAt).toLocaleString()
                            : "Never"}
                        </TableCell>
                        <TableCell className="px-4 py-3 text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {canEditStaff && (
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenEdit(staff)}
                                className="h-8 gap-1 text-xs"
                              >
                                <Edit3 size={13} />
                                <span>Edit</span>
                              </Button>
                            )}
                            {canDeactivateStaff &&
                              (staff.status === "Active" ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  disabled={isSelf}
                                  title={
                                    isSelf
                                      ? "Cannot deactivate your own active session"
                                      : "Deactivate user"
                                  }
                                  onClick={() => setDeactivatingUser(staff)}
                                  className="h-8 gap-1 border-red-200 text-xs text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/40"
                                >
                                  <Power size={13} />
                                  <span>Deactivate</span>
                                </Button>
                              ) : (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleActivateUser(staff)}
                                  className="h-8 gap-1 border-emerald-200 text-xs text-emerald-700 hover:bg-emerald-50 dark:border-emerald-900/50 dark:text-emerald-300 dark:hover:bg-emerald-950/40"
                                >
                                  <CheckCircle2 size={13} />
                                  <span>Activate</span>
                                </Button>
                              ))}
                            {canDeleteStaff && (
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                disabled={isSelf}
                                title={
                                  isSelf
                                    ? "Cannot delete your own active session"
                                    : `Delete ${staff.fullName}`
                                }
                                aria-label={`Delete ${staff.fullName}`}
                                onClick={() => setDeletingUser(staff)}
                                className="h-8 gap-1 text-xs"
                              >
                                <Trash2 size={13} />
                                <span>Delete</span>
                              </Button>
                            )}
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

      <UserFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        editingUser={editingUser}
      />

      <ConfirmAction
        open={deactivatingUser !== null}
        onOpenChange={(open) => {
          if (!open) setDeactivatingUser(null);
        }}
        title="Deactivate Staff User?"
        description={
          deactivatingUser
            ? `Deactivating "${deactivatingUser.fullName}" (@${deactivatingUser.username}) will prevent them from signing in. Historical billing records will be preserved.`
            : ""
        }
        confirmText="Deactivate User"
        destructive
        onConfirm={handleConfirmDeactivate}
      />

      <Dialog
        open={deletingUser !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeletingUser(null);
        }}
      >
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base font-semibold text-red-700 dark:text-red-400">
              <Trash2 size={17} />
              <span>Delete User?</span>
            </DialogTitle>
            <DialogDescription className="text-xs leading-relaxed text-[var(--sa-text-secondary)]">
              Are you sure you want to permanently delete this user account?
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {deletingUser && (
            <div className="space-y-2.5 rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3.5 text-xs dark:bg-[#141619]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sa-text-secondary)]">
                  Full Name
                </span>
                <span className="font-semibold text-[var(--sa-text-primary)]">
                  {deletingUser.fullName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sa-text-secondary)]">
                  Username
                </span>
                <span className="font-mono font-medium text-[var(--sa-text-primary)]">
                  @{deletingUser.username}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sa-text-secondary)]">
                  Assigned Role
                </span>
                <Badge variant="secondary">
                  {roleById.get(deletingUser.roleId)?.name ?? deletingUser.role}
                </Badge>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[var(--sa-text-secondary)]">
                  Account Status
                </span>
                <Badge
                  variant={
                    deletingUser.status === "Active" ? "success" : "danger"
                  }
                >
                  {deletingUser.status}
                </Badge>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={() => setDeletingUser(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={() => {
                if (!deletingUser || isDeleting) return;
                setIsDeleting(true);
                try {
                  const result = deleteUser(deletingUser.id);
                  if (result.success) {
                    toast.success(result.message);
                    setDeletingUser(null);
                  } else {
                    toast.error(result.message);
                  }
                } finally {
                  setIsDeleting(false);
                }
              }}
              className="gap-1.5"
            >
              {isDeleting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Trash2 size={14} />
              )}
              <span>Delete User</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
