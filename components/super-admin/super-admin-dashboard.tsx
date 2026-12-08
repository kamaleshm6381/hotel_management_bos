"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Boxes,
  Check,
  CheckCircle2,
  Copy,
  Gauge,
  Settings,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  UserCheck,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/common/page-header";
import { MasterControlPreview } from "@/components/super-admin/master-control-preview";
import { SuperAdminStatCard } from "@/components/super-admin/super-admin-stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FEATURE_CATALOG } from "@/features/features/feature-catalog";
import { MOCK_INSTALLATION_CONTROLS } from "@/features/super-admin/super-admin.mock";
import { useFeatureControlsStore } from "@/stores/feature-controls.store";
import { useInstallationSettingsStore } from "@/stores/installation-settings.store";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { useUserManagementStore } from "@/stores/user-management.store";

export function SuperAdminDashboard() {
  const users = useUserManagementStore((s) => s.users);
  const maxUsersLimit = useUserManagementStore((s) => s.maxUsersLimit);
  const usersLoaded = useUserManagementStore((s) => s.loaded);
  const loadUsers = useUserManagementStore((s) => s.loadUsers);

  const roles = useRoleManagementStore((s) => s.roles);
  const maxCustomRolesLimit = useRoleManagementStore(
    (s) => s.maxCustomRolesLimit
  );
  const rolesLoaded = useRoleManagementStore((s) => s.loaded);
  const loadRoles = useRoleManagementStore((s) => s.loadRoles);

  const featureConfig = useFeatureControlsStore((s) => s.config);
  const featuresLoaded = useFeatureControlsStore((s) => s.loaded);
  const loadFeatures = useFeatureControlsStore((s) => s.loadFeatures);

  const settingsConfig = useInstallationSettingsStore((s) => s.config);
  const settingsLoaded = useInstallationSettingsStore((s) => s.loaded);
  const loadSettings = useInstallationSettingsStore((s) => s.loadSettings);

  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (!usersLoaded) loadUsers();
    if (!rolesLoaded) loadRoles();
    if (!featuresLoaded) loadFeatures();
    if (!settingsLoaded) loadSettings();
  }, [
    usersLoaded,
    loadUsers,
    rolesLoaded,
    loadRoles,
    featuresLoaded,
    loadFeatures,
    settingsLoaded,
    loadSettings,
  ]);

  const customRolesCount = useMemo(
    () => roles.filter((r) => !r.isSystem).length,
    [roles]
  );
  const totalStaffUsers = users.length;
  const activeStaffUsers = useMemo(
    () => users.filter((u) => u.status === "Active").length,
    [users]
  );
  const inactiveStaffUsers = useMemo(
    () => users.filter((u) => u.status === "Inactive").length,
    [users]
  );

  const moduleFeatures = useMemo(
    () => FEATURE_CATALOG.filter((f) => f.category === "module"),
    []
  );
  const enabledModulesCount = useMemo(
    () =>
      moduleFeatures.filter(
        (f) => featureConfig.features[f.id]?.enabled ?? f.defaultEnabled
      ).length,
    [moduleFeatures, featureConfig]
  );
  const enabledFeaturesCount = useMemo(
    () =>
      FEATURE_CATALOG.filter(
        (f) => featureConfig.features[f.id]?.enabled ?? f.defaultEnabled
      ).length,
    [featureConfig]
  );

  const formattedCreatedDate = useMemo(() => {
    const raw = settingsConfig.installation.createdAt;
    if (!raw) return "Unavailable";
    const parsed = new Date(raw);
    return Number.isNaN(parsed.getTime())
      ? "Unavailable"
      : parsed.toLocaleDateString();
  }, [settingsConfig.installation.createdAt]);

  const handleCopyInstallationId = async () => {
    const value = settingsConfig.installation.installationId;
    if (!value || typeof navigator === "undefined" || !navigator.clipboard) {
      toast.error("Clipboard copy is unavailable in this browser.");
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(true);
      toast.success("Installation ID copied to clipboard.");
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      toast.error("Unable to copy Installation ID.");
    }
  };

  const quickControls = [
    {
      id: "users",
      title: "User Management",
      description:
        "Create, edit, activate, and deactivate restaurant staff accounts.",
      statusText: `${totalStaffUsers} / ${maxUsersLimit} staff`,
      badgeVariant: (totalStaffUsers >= maxUsersLimit ? "warning" : "brand") as
        | "warning"
        | "brand",
      href: "/super-admin/users",
      actionLabel: "Manage Users",
      icon: Users,
    },
    {
      id: "roles",
      title: "Role Management",
      description:
        "Configure system and custom roles with page and action permissions.",
      statusText: `${roles.length} roles · ${customRolesCount} custom`,
      badgeVariant: "info" as const,
      href: "/super-admin/roles",
      actionLabel: "Manage Roles",
      icon: Shield,
    },
    {
      id: "features",
      title: "Feature Controls",
      description:
        "Enable or disable installation modules and CSV/PDF export access.",
      statusText: `${enabledFeaturesCount} / ${FEATURE_CATALOG.length} enabled`,
      badgeVariant: (enabledFeaturesCount < FEATURE_CATALOG.length
        ? "warning"
        : "success") as "warning" | "success",
      href: "/super-admin/features",
      actionLabel: "Configure Features",
      icon: SlidersHorizontal,
    },
    {
      id: "limits",
      title: "Usage Limits",
      description:
        "Adjust maximum staff user and custom role capacity quotas.",
      statusText: `${maxUsersLimit} users · ${maxCustomRolesLimit} roles`,
      badgeVariant: "outline" as const,
      href: "/super-admin/limits",
      actionLabel: "Manage Limits",
      icon: Gauge,
    },
    {
      id: "settings",
      title: "Settings",
      description:
        "Manage installation identity, preferences, and JSON backups.",
      statusText: `v${settingsConfig.installation.applicationVersion}`,
      badgeVariant: "secondary" as const,
      href: "/super-admin/settings",
      actionLabel: "Open Settings",
      icon: Settings,
    },
  ];

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      {/* Dashboard Header */}
      <PageHeader
        title="Super Admin Dashboard"
        description="Monitor this installation and manage its master controls."
        icon={<ShieldCheck size={20} />}
        badge={
          <Badge variant="success" className="gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>{settingsConfig.installation.status}</span>
          </Badge>
        }
        actions={
          <Badge variant="outline" className="text-xs font-medium">
            {settingsConfig.installation.deploymentType}
          </Badge>
        }
      />

      {/* Four Installation KPI Cards */}
      <section aria-label="Installation Summary Metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SuperAdminStatCard
            title="Installation Status"
            value={settingsConfig.installation.status}
            subtitle={settingsConfig.installation.deploymentType}
            icon={CheckCircle2}
            tone="success"
          />
          <SuperAdminStatCard
            title="Staff Users"
            value={totalStaffUsers}
            subtitle={`${activeStaffUsers} active · ${inactiveStaffUsers} inactive`}
            icon={Users}
            tone="brand"
          />
          <SuperAdminStatCard
            title="Active Users"
            value={activeStaffUsers}
            subtitle={`Of ${maxUsersLimit} maximum staff slots`}
            icon={UserCheck}
            tone="info"
          />
          <SuperAdminStatCard
            title="Available Modules"
            value={`${enabledModulesCount} / ${moduleFeatures.length}`}
            subtitle="Core modules enabled in installation"
            icon={Boxes}
            tone={
              enabledModulesCount < moduleFeatures.length
                ? "warning"
                : "neutral"
            }
          />
        </div>
      </section>

      {/* Installation Overview + Quick Installation Controls */}
      <div className="grid grid-cols-1 gap-4 lg:gap-5 xl:grid-cols-12">
        {/* Installation Overview Section */}
        <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs xl:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-[var(--sa-border)] pb-3.5">
            <div className="flex items-center gap-2">
              <Activity
                size={16}
                className="shrink-0 text-[#A11D20] dark:text-red-400"
              />
              <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                Installation Overview
              </CardTitle>
            </div>
            <Badge variant="outline">Read-Only Summary</Badge>
          </CardHeader>
          <CardContent className="space-y-2.5 pt-4">
            <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sa-border)] bg-slate-50/70 px-3.5 py-2.5 text-[13px] dark:bg-[#141619]">
              <span className="text-[var(--sa-text-secondary)]">
                Installation Name
              </span>
              <span className="truncate font-semibold text-[var(--sa-text-primary)]">
                {settingsConfig.installation.installationName}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sa-border)] bg-slate-50/70 px-3.5 py-2.5 text-[13px] dark:bg-[#141619]">
              <span className="shrink-0 text-[var(--sa-text-secondary)]">
                Installation ID
              </span>
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="truncate font-mono text-xs font-semibold text-[var(--sa-text-primary)]">
                  {settingsConfig.installation.installationId || "Unavailable"}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleCopyInstallationId}
                  aria-label="Copy Installation ID"
                  className="h-6 w-6 shrink-0 p-0"
                >
                  {copiedId ? (
                    <Check size={12} className="text-emerald-600" />
                  ) : (
                    <Copy size={12} />
                  )}
                </Button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sa-border)] bg-slate-50/70 px-3.5 py-2.5 text-[13px] dark:bg-[#141619]">
              <span className="text-[var(--sa-text-secondary)]">
                Deployment Type
              </span>
              <span className="shrink-0 font-semibold text-[var(--sa-text-primary)]">
                {settingsConfig.installation.deploymentType}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sa-border)] bg-slate-50/70 px-3.5 py-2.5 text-[13px] dark:bg-[#141619]">
              <span className="text-[var(--sa-text-secondary)]">
                Installation Status
              </span>
              <Badge variant="success">
                {settingsConfig.installation.status}
              </Badge>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sa-border)] bg-slate-50/70 px-3.5 py-2.5 text-[13px] dark:bg-[#141619]">
              <span className="text-[var(--sa-text-secondary)]">
                Application Version
              </span>
              <span className="shrink-0 font-semibold financial-value text-[var(--sa-text-primary)]">
                v{settingsConfig.installation.applicationVersion}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--sa-border)] bg-slate-50/70 px-3.5 py-2.5 text-[13px] dark:bg-[#141619]">
              <span className="text-[var(--sa-text-secondary)]">
                Created Date
              </span>
              <span className="shrink-0 font-semibold financial-value text-[var(--sa-text-primary)]">
                {formattedCreatedDate}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Quick Installation Controls */}
        <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs xl:col-span-7">
          <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal
                size={16}
                className="shrink-0 text-[#A11D20] dark:text-red-400"
              />
              <div>
                <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                  Quick Installation Controls
                </CardTitle>
                <p className="mt-0.5 text-xs text-[var(--sa-text-secondary)]">
                  Jump directly to installation administration modules
                </p>
              </div>
            </div>
            <Badge variant="outline" className="self-start sm:self-auto">
              5 Modules
            </Badge>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-3.5 pt-4 sm:grid-cols-2">
            {quickControls.map((ctrl) => {
              const Icon = ctrl.icon;
              return (
                <Link
                  key={ctrl.id}
                  href={ctrl.href}
                  className="group flex flex-col justify-between gap-3 rounded-xl border border-[var(--sa-border)] bg-slate-50/60 p-4 transition-colors duration-150 hover:border-[#A11D20]/35 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none dark:bg-[#141619] dark:hover:border-red-800/60 dark:hover:bg-[#1E2226]"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                          <Icon size={15} />
                        </div>
                        <p className="text-sm font-semibold text-[var(--sa-text-primary)]">
                          {ctrl.title}
                        </p>
                      </div>
                      <Badge
                        variant={ctrl.badgeVariant}
                        className="financial-value shrink-0"
                      >
                        {ctrl.statusText}
                      </Badge>
                    </div>
                    <p className="text-xs leading-relaxed text-[var(--sa-text-secondary)]">
                      {ctrl.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-[var(--sa-border)]/70 pt-2.5 text-xs font-semibold text-[#A11D20] dark:text-red-400">
                    <span>{ctrl.actionLabel}</span>
                    <ArrowRight
                      size={13}
                      className="transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </div>
                </Link>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Installation Controls Reference */}
      <MasterControlPreview categories={MOCK_INSTALLATION_CONTROLS} />
    </div>
  );
}
