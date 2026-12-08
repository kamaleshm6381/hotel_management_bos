"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Gauge,
  Info,
  Loader2,
  RotateCcw,
  ShieldCheck,
  ShieldPlus,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/common/confirm-action";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DEFAULT_MAX_CUSTOM_ROLES,
  DEFAULT_MAX_STAFF_USERS,
} from "@/features/users/user-storage";
import { cn } from "@/lib/utils";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { useUserManagementStore } from "@/stores/user-management.store";

function parsePositiveInteger(raw: string): number | null {
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isInteger(parsed) || parsed < 1) return null;
  return parsed;
}

function getCapacityStatus(
  percent: number,
  atOrOverLimit: boolean,
  overLimit: boolean
): {
  label: string;
  barColor: string;
  badgeVariant: "brand" | "warning" | "danger";
} {
  if (overLimit) {
    return {
      label: "Over Limit",
      barColor: "bg-red-600 dark:bg-red-500",
      badgeVariant: "danger",
    };
  }
  if (atOrOverLimit || percent >= 100) {
    return {
      label: "At Limit",
      barColor: "bg-red-600 dark:bg-red-500",
      badgeVariant: "danger",
    };
  }
  if (percent >= 75) {
    return {
      label: "Approaching Limit",
      barColor: "bg-amber-500 dark:bg-amber-400",
      badgeVariant: "warning",
    };
  }
  return {
    label: "Normal",
    barColor: "bg-[#A11D20] dark:bg-[#B91C1C]",
    badgeVariant: "brand",
  };
}

export function UsageLimitsWorkspace() {
  const users = useUserManagementStore((s) => s.users);
  const maxUsersLimit = useUserManagementStore((s) => s.maxUsersLimit);
  const usersLoaded = useUserManagementStore((s) => s.loaded);
  const loadUsers = useUserManagementStore((s) => s.loadUsers);
  const updateMaxUsersLimit = useUserManagementStore(
    (s) => s.updateMaxUsersLimit
  );

  const roles = useRoleManagementStore((s) => s.roles);
  const maxCustomRolesLimit = useRoleManagementStore(
    (s) => s.maxCustomRolesLimit
  );
  const rolesLoaded = useRoleManagementStore((s) => s.loaded);
  const loadRoles = useRoleManagementStore((s) => s.loadRoles);
  const updateMaxCustomRolesLimit = useRoleManagementStore(
    (s) => s.updateMaxCustomRolesLimit
  );

  const [userLimitDraft, setUserLimitDraft] = useState<string | null>(null);
  const [roleLimitDraft, setRoleLimitDraft] = useState<string | null>(null);
  const [userLimitError, setUserLimitError] = useState("");
  const [roleLimitError, setRoleLimitError] = useState("");
  const [pendingUserReduction, setPendingUserReduction] = useState<
    number | null
  >(null);
  const [pendingRoleReduction, setPendingRoleReduction] = useState<
    number | null
  >(null);

  useEffect(() => {
    if (!usersLoaded) {
      loadUsers();
    }
    if (!rolesLoaded) {
      loadRoles();
    }
  }, [usersLoaded, loadUsers, rolesLoaded, loadRoles]);

  const userMetrics = useMemo(() => {
    const total = users.length;
    const active = users.filter((u) => u.status === "Active").length;
    const inactive = users.filter((u) => u.status === "Inactive").length;
    const available = Math.max(0, maxUsersLimit - total);
    const percent =
      maxUsersLimit > 0
        ? Math.min(100, Math.round((total / maxUsersLimit) * 100))
        : 0;
    return {
      total,
      active,
      inactive,
      available,
      percent,
      atOrOverLimit: total >= maxUsersLimit,
      overLimit: total > maxUsersLimit,
    };
  }, [users, maxUsersLimit]);

  const roleMetrics = useMemo(() => {
    const systemCount = roles.filter((r) => r.isSystem).length;
    const customCount = roles.filter((r) => !r.isSystem).length;
    const available = Math.max(0, maxCustomRolesLimit - customCount);
    const percent =
      maxCustomRolesLimit > 0
        ? Math.min(100, Math.round((customCount / maxCustomRolesLimit) * 100))
        : 0;
    return {
      systemCount,
      customCount,
      available,
      percent,
      atOrOverLimit: customCount >= maxCustomRolesLimit,
      overLimit: customCount > maxCustomRolesLimit,
    };
  }, [roles, maxCustomRolesLimit]);

  const displayedUserLimit = userLimitDraft ?? String(maxUsersLimit);
  const displayedRoleLimit = roleLimitDraft ?? String(maxCustomRolesLimit);

  const parsedUserDraft = parsePositiveInteger(displayedUserLimit);
  const isUserDraftBelowUsage =
    parsedUserDraft !== null && parsedUserDraft < userMetrics.total;

  const parsedRoleDraft = parsePositiveInteger(displayedRoleLimit);
  const isRoleDraftBelowUsage =
    parsedRoleDraft !== null && parsedRoleDraft < roleMetrics.customCount;

  const userStatus = getCapacityStatus(
    userMetrics.percent,
    userMetrics.atOrOverLimit,
    userMetrics.overLimit
  );
  const roleStatus = getCapacityStatus(
    roleMetrics.percent,
    roleMetrics.atOrOverLimit,
    roleMetrics.overLimit
  );

  const totalAvailableCapacity = userMetrics.available + roleMetrics.available;

  const applyUserLimit = (nextLimit: number) => {
    const result = updateMaxUsersLimit(nextLimit);
    if (result.success) {
      setUserLimitDraft(null);
      setUserLimitError("");
      toast.success(result.message);
    } else {
      setUserLimitError(result.message);
      toast.error(result.message);
    }
  };

  const handleSaveUserLimit = () => {
    const parsed = parsePositiveInteger(displayedUserLimit);
    if (parsed === null) {
      const msg =
        "Maximum staff users must be a positive whole number (1 or greater).";
      setUserLimitError(msg);
      toast.error(msg);
      return;
    }

    setUserLimitError("");
    if (parsed < userMetrics.total) {
      setPendingUserReduction(parsed);
      return;
    }
    applyUserLimit(parsed);
  };

  const handleRestoreDefaultUserLimit = () => {
    setUserLimitError("");
    if (DEFAULT_MAX_STAFF_USERS < userMetrics.total) {
      setPendingUserReduction(DEFAULT_MAX_STAFF_USERS);
      return;
    }
    applyUserLimit(DEFAULT_MAX_STAFF_USERS);
  };

  const applyRoleLimit = (nextLimit: number) => {
    const result = updateMaxCustomRolesLimit(nextLimit);
    if (result.success) {
      setRoleLimitDraft(null);
      setRoleLimitError("");
      toast.success(result.message);
    } else {
      setRoleLimitError(result.message);
      toast.error(result.message);
    }
  };

  const handleSaveRoleLimit = () => {
    const parsed = parsePositiveInteger(displayedRoleLimit);
    if (parsed === null) {
      const msg =
        "Maximum custom roles must be a positive whole number (1 or greater).";
      setRoleLimitError(msg);
      toast.error(msg);
      return;
    }

    setRoleLimitError("");
    if (parsed < roleMetrics.customCount) {
      setPendingRoleReduction(parsed);
      return;
    }
    applyRoleLimit(parsed);
  };

  const handleRestoreDefaultRoleLimit = () => {
    setRoleLimitError("");
    if (DEFAULT_MAX_CUSTOM_ROLES < roleMetrics.customCount) {
      setPendingRoleReduction(DEFAULT_MAX_CUSTOM_ROLES);
      return;
    }
    applyRoleLimit(DEFAULT_MAX_CUSTOM_ROLES);
  };

  const loaded = usersLoaded && rolesLoaded;

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <PageHeader
        title="Usage Limits"
        description="Configure installation-level capacity limits for staff users and custom roles."
        icon={<Gauge size={20} />}
        badge={<Badge variant="brand">Installation Quotas</Badge>}
      />

      {/* Four Usage Overview KPI Cards */}
      <section aria-label="Usage Limits Summary">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Staff Users"
            value={`${userMetrics.total} / ${maxUsersLimit}`}
            subtitle={`${userMetrics.available} available user slots`}
            icon={Users}
            tone={userMetrics.atOrOverLimit ? "warning" : "brand"}
          />
          <StatCard
            title="Active Staff Users"
            value={userMetrics.active}
            subtitle={`${userMetrics.inactive} inactive accounts`}
            icon={UserCheck}
            tone="success"
          />
          <StatCard
            title="Custom Roles"
            value={`${roleMetrics.customCount} / ${maxCustomRolesLimit}`}
            subtitle={`${roleMetrics.systemCount} system roles excluded`}
            icon={ShieldPlus}
            tone={roleMetrics.atOrOverLimit ? "warning" : "info"}
          />
          <StatCard
            title="Available Capacity"
            value={totalAvailableCapacity}
            subtitle={`${userMetrics.available} user · ${roleMetrics.available} role slots`}
            icon={Gauge}
            tone={totalAvailableCapacity === 0 ? "danger" : "neutral"}
          />
        </div>
      </section>

      {!loaded ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--sa-text-secondary)]">
          <Loader2 size={16} className="animate-spin text-[#A11D20]" />
          <span>Loading installation usage limits...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
          {/* Staff User Capacity Panel */}
          <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
            <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                  <Users size={16} />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                    Staff User Limit
                  </CardTitle>
                  <p className="text-xs text-[var(--sa-text-secondary)]">
                    Super Admin account is excluded from staff user counts.
                  </p>
                </div>
              </div>
              <Badge
                variant={userStatus.badgeVariant}
                className="financial-value self-start sm:self-auto"
              >
                {userStatus.label} · {userMetrics.total} / {maxUsersLimit}
              </Badge>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              {/* Progress Indicator */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--sa-text-secondary)]">
                    Staff capacity utilization
                  </span>
                  <span className="font-semibold financial-value text-[var(--sa-text-primary)]">
                    {userMetrics.percent}% ({userMetrics.total} used ·{" "}
                    {userMetrics.available} left)
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={userMetrics.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Staff user limit utilization"
                  className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#252A30]"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-200 motion-reduce:transition-none",
                      userStatus.barColor
                    )}
                    style={{ width: `${userMetrics.percent}%` }}
                  />
                </div>
              </div>

              {/* Usage Breakdown */}
              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 p-2.5 dark:bg-[#141619]">
                  <p className="text-[var(--sa-text-secondary)]">Maximum</p>
                  <p className="mt-0.5 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                    {maxUsersLimit}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 p-2.5 dark:bg-[#141619]">
                  <p className="text-[var(--sa-text-secondary)]">Used</p>
                  <p className="mt-0.5 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                    {userMetrics.total}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 p-2.5 dark:bg-[#141619]">
                  <p className="text-[var(--sa-text-secondary)]">Active</p>
                  <p className="mt-0.5 text-sm font-semibold financial-value text-emerald-700 dark:text-emerald-400">
                    {userMetrics.active}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 p-2.5 dark:bg-[#141619]">
                  <p className="text-[var(--sa-text-secondary)]">Remaining</p>
                  <p className="mt-0.5 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                    {userMetrics.available}
                  </p>
                </div>
              </div>

              {isUserDraftBelowUsage && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
                >
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  <span>
                    Proposed limit ({parsedUserDraft}) is below current staff
                    usage ({userMetrics.total}). Existing accounts will be
                    preserved, and new user creation will be blocked.
                  </span>
                </div>
              )}

              {userMetrics.atOrOverLimit && !isUserDraftBelowUsage && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
                >
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  <span>
                    {userMetrics.overLimit
                      ? `Current staff users (${userMetrics.total}) exceed the configured limit (${maxUsersLimit}). Existing users remain intact, but new user creation is blocked.`
                      : `Staff user limit (${maxUsersLimit}) reached. New user creation is blocked until slots are freed or the limit is increased.`}
                  </span>
                </div>
              )}

              {/* Limit Form */}
              <div className="space-y-2 border-t border-[var(--sa-border)] pt-3.5">
                <Label
                  htmlFor="max-staff-users-input"
                  className="text-xs font-medium text-[var(--sa-text-primary)]"
                >
                  Maximum Staff Users Allowed
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id="max-staff-users-input"
                    type="number"
                    min={1}
                    step={1}
                    value={displayedUserLimit}
                    onChange={(e) => {
                      setUserLimitDraft(e.target.value);
                      if (userLimitError) setUserLimitError("");
                    }}
                    className="h-9 w-28 financial-value"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveUserLimit}
                    className="h-9 text-xs font-semibold"
                  >
                    Save Limit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRestoreDefaultUserLimit}
                    disabled={maxUsersLimit === DEFAULT_MAX_STAFF_USERS}
                    className="h-9 gap-1 text-xs"
                  >
                    <RotateCcw size={13} />
                    <span>Restore Default ({DEFAULT_MAX_STAFF_USERS})</span>
                  </Button>
                </div>
                {userLimitError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {userLimitError}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Custom Role Capacity Panel */}
          <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
            <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400">
                  <ShieldPlus size={16} />
                </div>
                <div>
                  <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                    Custom Role Limit
                  </CardTitle>
                  <p className="text-xs text-[var(--sa-text-secondary)]">
                    Built-in system roles and Super Admin are excluded.
                  </p>
                </div>
              </div>
              <Badge
                variant={roleStatus.badgeVariant}
                className="financial-value self-start sm:self-auto"
              >
                {roleStatus.label} · {roleMetrics.customCount} /{" "}
                {maxCustomRolesLimit}
              </Badge>
            </CardHeader>

            <CardContent className="space-y-4 pt-4">
              {/* Progress Indicator */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[var(--sa-text-secondary)]">
                    Custom role utilization
                  </span>
                  <span className="font-semibold financial-value text-[var(--sa-text-primary)]">
                    {roleMetrics.percent}% ({roleMetrics.customCount} used ·{" "}
                    {roleMetrics.available} left)
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={roleMetrics.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Custom role limit utilization"
                  className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#252A30]"
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-200 motion-reduce:transition-none",
                      roleStatus.barColor
                    )}
                    style={{ width: `${roleMetrics.percent}%` }}
                  />
                </div>
              </div>

              {/* Usage Breakdown */}
              <div className="grid grid-cols-2 gap-2.5 text-xs sm:grid-cols-4">
                <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 p-2.5 dark:bg-[#141619]">
                  <p className="text-[var(--sa-text-secondary)]">Maximum</p>
                  <p className="mt-0.5 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                    {maxCustomRolesLimit}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 p-2.5 dark:bg-[#141619]">
                  <p className="text-[var(--sa-text-secondary)]">Custom</p>
                  <p className="mt-0.5 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                    {roleMetrics.customCount}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 p-2.5 dark:bg-[#141619]">
                  <p className="text-[var(--sa-text-secondary)]">Remaining</p>
                  <p className="mt-0.5 text-sm font-semibold financial-value text-emerald-700 dark:text-emerald-400">
                    {roleMetrics.available}
                  </p>
                </div>
                <div className="rounded-lg border border-[var(--sa-border)] bg-slate-50/70 p-2.5 dark:bg-[#141619]">
                  <p className="text-[var(--sa-text-secondary)]">System</p>
                  <p className="mt-0.5 text-sm font-semibold financial-value text-[var(--sa-text-secondary)]">
                    {roleMetrics.systemCount} (excluded)
                  </p>
                </div>
              </div>

              {isRoleDraftBelowUsage && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
                >
                  <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                  <span>
                    Proposed limit ({parsedRoleDraft}) is below current custom
                    role count ({roleMetrics.customCount}). Existing roles will
                    be preserved, and new role creation will be blocked.
                  </span>
                </div>
              )}

              {roleMetrics.atOrOverLimit && !isRoleDraftBelowUsage && (
                <div
                  role="status"
                  className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
                >
                  <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                  <span>
                    {roleMetrics.overLimit
                      ? `Current custom roles (${roleMetrics.customCount}) exceed the configured limit (${maxCustomRolesLimit}). Existing roles remain intact, but new role creation is blocked.`
                      : `Custom role limit (${maxCustomRolesLimit}) reached. New role creation is blocked until unused custom roles are deleted or the limit is increased.`}
                  </span>
                </div>
              )}

              {/* Limit Form */}
              <div className="space-y-2 border-t border-[var(--sa-border)] pt-3.5">
                <Label
                  htmlFor="max-custom-roles-input"
                  className="text-xs font-medium text-[var(--sa-text-primary)]"
                >
                  Maximum Custom Roles Allowed
                </Label>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    id="max-custom-roles-input"
                    type="number"
                    min={1}
                    step={1}
                    value={displayedRoleLimit}
                    onChange={(e) => {
                      setRoleLimitDraft(e.target.value);
                      if (roleLimitError) setRoleLimitError("");
                    }}
                    className="h-9 w-28 financial-value"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveRoleLimit}
                    className="h-9 text-xs font-semibold"
                  >
                    Save Limit
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRestoreDefaultRoleLimit}
                    disabled={maxCustomRolesLimit === DEFAULT_MAX_CUSTOM_ROLES}
                    className="h-9 gap-1 text-xs"
                  >
                    <RotateCcw size={13} />
                    <span>Restore Default ({DEFAULT_MAX_CUSTOM_ROLES})</span>
                  </Button>
                </div>
                {roleLimitError && (
                  <p className="text-xs font-medium text-red-600 dark:text-red-400">
                    {roleLimitError}
                  </p>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Installation Limit Policy */}
      <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
        <CardHeader className="border-b border-[var(--sa-border)] pb-3.5">
          <CardTitle className="flex items-center gap-2 text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
            <Info size={16} className="text-[#A11D20] dark:text-red-400" />
            <span>Installation Limit Policy</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-3.5 pt-4 text-xs text-[var(--sa-text-secondary)] md:grid-cols-3">
          <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3.5 dark:bg-[#141619]">
            <div className="flex items-center gap-2 text-[var(--sa-text-primary)]">
              <ShieldCheck
                size={14}
                className="shrink-0 text-[#A11D20] dark:text-red-400"
              />
              <p className="font-semibold">Installation Scope &amp; Exclusions</p>
            </div>
            <p className="mt-1.5 leading-relaxed">
              Quotas apply to this individual restaurant installation. The Super
              Admin account is excluded from staff-user limits, and built-in
              system roles are excluded from custom-role limits.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3.5 dark:bg-[#141619]">
            <div className="flex items-center gap-2 text-[var(--sa-text-primary)]">
              <AlertTriangle
                size={14}
                className="shrink-0 text-amber-600 dark:text-amber-400"
              />
              <p className="font-semibold">Non-Destructive Reductions</p>
            </div>
            <p className="mt-1.5 leading-relaxed">
              Reducing a limit below current usage never deletes existing staff
              users or custom roles. New creation is restricted when capacity is
              reached until slots are freed or the limit increases.
            </p>
          </div>
          <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3.5 dark:bg-[#141619]">
            <div className="flex items-center gap-2 text-[var(--sa-text-primary)]">
              <UserCheck
                size={14}
                className="shrink-0 text-emerald-600 dark:text-emerald-400"
              />
              <p className="font-semibold">Editing Remains Allowed</p>
            </div>
            <p className="mt-1.5 leading-relaxed">
              Existing staff profiles, status updates, role assignments, and
              custom role permissions remain editable even when the installation
              is at capacity.
            </p>
          </div>
        </CardContent>
      </Card>

      <ConfirmAction
        open={pendingUserReduction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingUserReduction(null);
        }}
        title="Lower Staff User Limit Below Current Usage?"
        description={
          pendingUserReduction !== null
            ? `You currently have ${userMetrics.total} staff users, which is above the new limit of ${pendingUserReduction}. Existing users will NOT be deleted, but creating new staff users will be blocked.`
            : ""
        }
        confirmText="Lower Limit"
        destructive
        onConfirm={() => {
          if (pendingUserReduction !== null) {
            applyUserLimit(pendingUserReduction);
            setPendingUserReduction(null);
          }
        }}
      />

      <ConfirmAction
        open={pendingRoleReduction !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRoleReduction(null);
        }}
        title="Lower Custom Role Limit Below Current Usage?"
        description={
          pendingRoleReduction !== null
            ? `You currently have ${roleMetrics.customCount} custom roles, which is above the new limit of ${pendingRoleReduction}. Existing custom roles will NOT be deleted, but creating new custom roles will be blocked.`
            : ""
        }
        confirmText="Lower Limit"
        destructive
        onConfirm={() => {
          if (pendingRoleReduction !== null) {
            applyRoleLimit(pendingRoleReduction);
            setPendingRoleReduction(null);
          }
        }}
      />
    </div>
  );
}
