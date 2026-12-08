"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import {
  AlertTriangle,
  Building2,
  Check,
  Copy,
  Database,
  Download,
  Info,
  KeyRound,
  Loader2,
  Palette,
  Save,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Upload,
  UserCog,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/common/page-header";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { FEATURE_CATALOG } from "@/features/features/feature-catalog";
import {
  applyInstallationBackup,
  downloadInstallationBackup,
  parseAndValidateBackup,
  type BackupPreviewSummary,
  type InstallationBackupPayload,
} from "@/features/super-admin/installation-backup";
import {
  APPLICATION_VERSION,
  FRAMEWORK_VERSION,
} from "@/features/super-admin/installation-settings-storage";
import type {
  ApplicationPreferenceSettings,
  DateDisplayFormat,
  DefaultLandingPagePreference,
  DefaultThemePreference,
  NumberDisplayFormat,
  SuperAdminSettingsSectionId,
  TimeDisplayFormat,
} from "@/features/super-admin/installation-settings.types";
import { cn } from "@/lib/utils";
import { superAdminConfig } from "@/src/config/superAdminConfig";
import { useAuthStore } from "@/stores/auth.store";
import { useFeatureControlsStore } from "@/stores/feature-controls.store";
import { useInstallationSettingsStore } from "@/stores/installation-settings.store";
import { useRoleManagementStore } from "@/stores/role-management.store";
import { useUserManagementStore } from "@/stores/user-management.store";

const SECTIONS: {
  id: SuperAdminSettingsSectionId;
  label: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  {
    id: "installation",
    label: "Installation Information",
    description: "Identity & deployment details",
    icon: Building2,
  },
  {
    id: "account",
    label: "Super Admin Account",
    description: "Profile & credential policy",
    icon: UserCog,
  },
  {
    id: "security",
    label: "Security & Session",
    description: "Active session & prototype notice",
    icon: ShieldCheck,
  },
  {
    id: "preferences",
    label: "Application Preferences",
    description: "Appearance, regional & defaults",
    icon: Palette,
  },
  {
    id: "data",
    label: "Data Management",
    description: "Local Storage & JSON backup",
    icon: Database,
  },
  {
    id: "system",
    label: "System Information",
    description: "Runtime & live usage overview",
    icon: Info,
  },
];

export function SuperAdminSettingsWorkspace() {
  const { theme } = useTheme();
  const authUser = useAuthStore((s) => s.user);
  const config = useInstallationSettingsStore((s) => s.config);
  const loaded = useInstallationSettingsStore((s) => s.loaded);
  const loadSettings = useInstallationSettingsStore((s) => s.loadSettings);
  const updateInstallationName = useInstallationSettingsStore(
    (s) => s.updateInstallationName
  );
  const updateSuperAdminDisplayName = useInstallationSettingsStore(
    (s) => s.updateSuperAdminDisplayName
  );
  const updateSessionPreferences = useInstallationSettingsStore(
    (s) => s.updateSessionPreferences
  );
  const updateApplicationPreferences = useInstallationSettingsStore(
    (s) => s.updateApplicationPreferences
  );

  const featureConfig = useFeatureControlsStore((s) => s.config);
  const featuresLoaded = useFeatureControlsStore((s) => s.loaded);
  const loadFeatures = useFeatureControlsStore((s) => s.loadFeatures);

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

  useEffect(() => {
    if (!loaded) loadSettings();
    if (!featuresLoaded) loadFeatures();
    if (!usersLoaded) loadUsers();
    if (!rolesLoaded) loadRoles();
  }, [
    loaded,
    loadSettings,
    featuresLoaded,
    loadFeatures,
    usersLoaded,
    loadUsers,
    rolesLoaded,
    loadRoles,
  ]);

  const [activeSection, setActiveSection] =
    useState<SuperAdminSettingsSectionId>("installation");
  const [copiedId, setCopiedId] = useState(false);

  // Draft overrides (null = clean / synced with store)
  const [instNameDraft, setInstNameDraft] = useState<string | null>(null);
  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const [sessionDraft, setSessionDraft] = useState<{
    idleWarningEnabled: boolean;
    sessionTimeoutMinutes: string;
  } | null>(null);
  const [prefsDraft, setPrefsDraft] =
    useState<ApplicationPreferenceSettings | null>(null);

  const [formError, setFormError] = useState("");

  // Backup restore state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [pendingRestore, setPendingRestore] = useState<{
    backup: InstallationBackupPayload;
    preview: BackupPreviewSummary;
  } | null>(null);

  const displayedInstName =
    instNameDraft ?? config.installation.installationName;
  const displayedDisplayName =
    displayNameDraft ?? config.superAdminProfile.displayName;
  const displayedSession = sessionDraft ?? {
    idleWarningEnabled: config.sessionPreferences.idleWarningEnabled,
    sessionTimeoutMinutes: String(
      config.sessionPreferences.sessionTimeoutMinutes
    ),
  };
  const displayedPrefs = prefsDraft ?? config.applicationPreferences;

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
  const customRolesCount = useMemo(
    () => roles.filter((r) => !r.isSystem).length,
    [roles]
  );

  const handleCopyInstallationId = async () => {
    const value = config.installation.installationId;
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

  const handleSaveInstallation = () => {
    setFormError("");
    const result = updateInstallationName(displayedInstName);
    if (result.success) {
      setInstNameDraft(null);
      toast.success(result.message);
    } else {
      setFormError(result.message);
      toast.error(result.message);
    }
  };

  const handleSaveAccount = () => {
    setFormError("");
    const result = updateSuperAdminDisplayName(displayedDisplayName);
    if (result.success) {
      setDisplayNameDraft(null);
      toast.success(result.message);
    } else {
      setFormError(result.message);
      toast.error(result.message);
    }
  };

  const handleSaveSession = () => {
    setFormError("");
    const trimmed = displayedSession.sessionTimeoutMinutes.trim();
    if (!/^\d+$/.test(trimmed)) {
      const msg = "Session timeout must be a whole number (5–480 minutes).";
      setFormError(msg);
      toast.error(msg);
      return;
    }
    const minutes = Number(trimmed);
    const result = updateSessionPreferences({
      idleWarningEnabled: displayedSession.idleWarningEnabled,
      sessionTimeoutMinutes: minutes,
    });
    if (result.success) {
      setSessionDraft(null);
      toast.success(result.message);
    } else {
      setFormError(result.message);
      toast.error(result.message);
    }
  };

  const handleSavePrefs = () => {
    setFormError("");
    const result = updateApplicationPreferences(displayedPrefs);
    if (result.success) {
      setPrefsDraft(null);
      toast.success(result.message);
    } else {
      setFormError(result.message);
      toast.error(result.message);
    }
  };

  const handleExportBackup = () => {
    const ok = downloadInstallationBackup();
    if (ok) {
      toast.success(
        "Installation JSON backup downloaded (passwords excluded)."
      );
    } else {
      toast.error("Unable to generate backup file.");
    }
  };

  const handleBackupFileSelected = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    try {
      const rawText = await file.text();
      const parsed = parseAndValidateBackup(rawText);
      if (!parsed.valid) {
        toast.error("Invalid backup file", { description: parsed.message });
        return;
      }
      setPendingRestore({
        backup: parsed.backup,
        preview: parsed.preview,
      });
    } catch {
      toast.error("Failed to read selected backup file.");
    }
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    const result = applyInstallationBackup(pendingRestore.backup);
    if (result.success) {
      setInstNameDraft(null);
      setDisplayNameDraft(null);
      setSessionDraft(null);
      setPrefsDraft(null);
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    setPendingRestore(null);
  };

  const handleSectionChange = (id: SuperAdminSettingsSectionId) => {
    setFormError("");
    setActiveSection(id);
  };

  const formattedCreatedDate = useMemo(() => {
    if (!config.installation.createdAt) return "Unavailable";
    const parsed = new Date(config.installation.createdAt);
    return Number.isNaN(parsed.getTime())
      ? "Unavailable"
      : parsed.toLocaleString();
  }, [config.installation.createdAt]);

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <PageHeader
        title="Super Admin Settings"
        description="Manage installation identity, Super Admin profile, session preferences, and prototype data backups."
        icon={<Settings size={20} />}
        badge={<Badge variant="brand">Installation Settings</Badge>}
      />

      {!loaded ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--sa-text-secondary)]">
          <Loader2 size={16} className="animate-spin text-[#A11D20]" />
          <span>Loading installation settings...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
          {/* Mobile Section Selector */}
          <div className="lg:hidden">
            <Label htmlFor="sa-settings-mobile-nav" className="sr-only">
              Settings Section
            </Label>
            <Select
              value={activeSection}
              onValueChange={(val) =>
                handleSectionChange(val as SuperAdminSettingsSectionId)
              }
            >
              <SelectTrigger
                id="sa-settings-mobile-nav"
                aria-label="Select settings section"
                className="bg-[var(--sa-surface-card)]"
              >
                <SelectValue placeholder="Select settings section" />
              </SelectTrigger>
              <SelectContent>
                {SECTIONS.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Left Settings Navigation (Desktop) */}
          <aside className="hidden lg:col-span-3 lg:block">
            <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] p-2 shadow-2xs">
              <nav
                aria-label="Super Admin Settings Sections"
                className="space-y-1"
              >
                {SECTIONS.map((section) => {
                  const Icon = section.icon;
                  const active = activeSection === section.id;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      aria-current={active ? "page" : undefined}
                      onClick={() => handleSectionChange(section.id)}
                      className={cn(
                        "flex w-full cursor-pointer items-start gap-2.5 rounded-lg border-l-2 px-3 py-2.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A11D20] motion-reduce:transition-none",
                        active
                          ? "border-[#A11D20] bg-red-50/90 text-[#A11D20] dark:border-red-400 dark:bg-red-950/40 dark:text-red-300"
                          : "border-transparent text-[var(--sa-text-secondary)] hover:bg-slate-50 hover:text-[var(--sa-text-primary)] dark:hover:bg-[#252A30]"
                      )}
                    >
                      <Icon size={16} className="mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold leading-tight">
                          {section.label}
                        </p>
                        <p className="mt-0.5 truncate text-[11px] opacity-80">
                          {section.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </nav>
            </Card>
          </aside>

          {/* Right Active Section Content */}
          <div className="lg:col-span-9">
            {formError && (
              <div
                role="alert"
                className="mb-4 flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/50 dark:bg-red-950/35 dark:text-red-300"
              >
                <AlertTriangle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {/* 1. Installation Information */}
            {activeSection === "installation" && (
              <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
                <CardHeader className="border-b border-[var(--sa-border)] pb-3.5">
                  <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                    Installation Information
                  </CardTitle>
                  <p className="text-xs text-[var(--sa-text-secondary)]">
                    Identity and deployment metadata for this single-restaurant
                    EveryKadai installation.
                  </p>
                </CardHeader>
                <CardContent className="space-y-5 pt-5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="sa-installation-name">
                        Installation Name *
                      </Label>
                      <span className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Editable
                      </span>
                    </div>
                    <Input
                      id="sa-installation-name"
                      value={displayedInstName}
                      onChange={(e) => setInstNameDraft(e.target.value)}
                      placeholder="e.g., EveryKadai Main Restaurant"
                    />
                    <p className="text-[11.5px] text-[var(--sa-text-secondary)]">
                      Display label identifying this restaurant installation in
                      settings and configuration backups.
                    </p>
                  </div>

                  {/* Read-Only Metadata Grid */}
                  <div className="space-y-2.5 border-t border-[var(--sa-border)] pt-4">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                        Read-Only Installation Identity
                      </p>
                      <Badge variant="outline">System Managed</Badge>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Software Name
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                          {config.installation.softwareName || "EveryKadai"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                            Installation ID
                          </p>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleCopyInstallationId}
                            aria-label="Copy Installation ID"
                            className="h-6 gap-1 px-1.5 text-[11px]"
                          >
                            {copiedId ? (
                              <>
                                <Check size={12} className="text-emerald-600" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy size={12} />
                                <span>Copy</span>
                              </>
                            )}
                          </Button>
                        </div>
                        <p className="mt-1 break-all font-mono text-xs font-semibold text-[var(--sa-text-primary)]">
                          {config.installation.installationId || "Unavailable"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Deployment Type
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                          {config.installation.deploymentType ||
                            "Single Restaurant Installation"}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Installation Created Date
                        </p>
                        <p className="mt-1 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                          {formattedCreatedDate}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Application Version
                        </p>
                        <p className="mt-1 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                          v{config.installation.applicationVersion || APPLICATION_VERSION}
                        </p>
                      </div>

                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Installation Status
                        </p>
                        <Badge variant="success" className="mt-1.5">
                          {config.installation.status || "Active"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-[var(--sa-border)] pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={instNameDraft === null}
                      onClick={() => {
                        setInstNameDraft(null);
                        setFormError("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={instNameDraft === null}
                      onClick={handleSaveInstallation}
                      className="gap-1.5"
                    >
                      <Save size={14} />
                      <span>Save Changes</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 2. Super Admin Account */}
            {activeSection === "account" && (
              <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
                <CardHeader className="border-b border-[var(--sa-border)] pb-3.5">
                  <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                    Super Admin Account
                  </CardTitle>
                  <p className="text-xs text-[var(--sa-text-secondary)]">
                    Manage your Super Admin display profile. Credentials remain
                    isolated from browser Local Storage.
                  </p>
                </CardHeader>
                <CardContent className="space-y-5 pt-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Username
                        </p>
                        <Badge variant="outline">Read-Only</Badge>
                      </div>
                      <p className="mt-1 font-mono text-sm font-semibold text-[var(--sa-text-primary)]">
                        {superAdminConfig.username}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Account Type
                      </p>
                      <p className="mt-1.5 text-sm font-semibold text-[var(--sa-text-primary)]">
                        {superAdminConfig.role}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Account Status
                      </p>
                      <Badge variant="success" className="mt-1.5">
                        Active
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label htmlFor="sa-display-name">
                        Account Display Name *
                      </Label>
                      <span className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Editable
                      </span>
                    </div>
                    <Input
                      id="sa-display-name"
                      value={displayedDisplayName}
                      onChange={(e) => setDisplayNameDraft(e.target.value)}
                      placeholder="e.g., Super Admin"
                    />
                  </div>

                  <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-[var(--sa-border)] bg-slate-50/60 p-4 dark:bg-[#141619]">
                    <KeyRound
                      size={16}
                      className="mt-0.5 shrink-0 text-slate-400"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[var(--sa-text-primary)]">
                          Password &amp; Credential Policy
                        </p>
                        <Badge variant="secondary">
                          Requires Backend Auth
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--sa-text-secondary)]">
                        In this frontend prototype, Super Admin credentials are
                        configured at the code/environment level and are never
                        displayed, exported, or stored in Local Storage. Secure
                        password changes require server-side authentication.
                      </p>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-[var(--sa-border)] pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={displayNameDraft === null}
                      onClick={() => {
                        setDisplayNameDraft(null);
                        setFormError("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={displayNameDraft === null}
                      onClick={handleSaveAccount}
                      className="gap-1.5"
                    >
                      <Save size={14} />
                      <span>Save Changes</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 3. Security & Session */}
            {activeSection === "security" && (
              <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
                <CardHeader className="border-b border-[var(--sa-border)] pb-3.5">
                  <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                    Security &amp; Session
                  </CardTitle>
                  <p className="text-xs text-[var(--sa-text-secondary)]">
                    Review current authentication state and prototype security
                    boundaries.
                  </p>
                </CardHeader>
                <CardContent className="space-y-4 pt-5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Authentication Mode
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                        Frontend Prototype
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Session Status
                      </p>
                      <Badge variant="success" className="mt-1.5">
                        {authUser ? "Authenticated" : "Signed Out"}
                      </Badge>
                    </div>
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Account Type
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[var(--sa-text-primary)]">
                        {authUser?.accountType ?? "super_admin"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Session Storage
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-[var(--sa-text-primary)]">
                        {authUser?.rememberMe === false
                          ? "sessionStorage"
                          : "localStorage"}
                      </p>
                    </div>
                  </div>

                  {/* Prototype Security Limitation Notice */}
                  <div
                    role="note"
                    className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
                  >
                    <ShieldAlert size={17} className="mt-0.5 shrink-0" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Frontend Prototype Security Notice
                      </p>
                      <p className="leading-relaxed">
                        Authentication in this prototype is frontend-based and
                        relies on browser storage for persistence. Frontend-only
                        controls are not production-grade security; a production
                        deployment requires server-side authentication, session
                        verification, and role authorization.
                      </p>
                    </div>
                  </div>

                  {/* Session UI Preferences */}
                  <div className="space-y-3.5 border-t border-[var(--sa-border)] pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Session Reminder Preferences (UI Only)
                    </p>
                    <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--sa-border)] bg-slate-50/60 p-4 dark:bg-[#141619]">
                      <div>
                        <p className="text-sm font-semibold text-[var(--sa-text-primary)]">
                          Idle Session Reminder Preference
                        </p>
                        <p className="text-xs text-[var(--sa-text-secondary)]">
                          Frontend UI preference only — does not enforce
                          server-side token expiration.
                        </p>
                      </div>
                      <Switch
                        aria-label="Toggle idle session reminder preference"
                        checked={displayedSession.idleWarningEnabled}
                        onCheckedChange={(checked) =>
                          setSessionDraft({
                            ...displayedSession,
                            idleWarningEnabled: checked,
                          })
                        }
                        className="data-[state=checked]:bg-[#A11D20] dark:data-[state=checked]:bg-[#B91C1C]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="sa-session-timeout">
                        Preferred Reminder Window (Minutes, 5–480)
                      </Label>
                      <Input
                        id="sa-session-timeout"
                        type="number"
                        min={5}
                        max={480}
                        step={1}
                        value={displayedSession.sessionTimeoutMinutes}
                        onChange={(e) =>
                          setSessionDraft({
                            ...displayedSession,
                            sessionTimeoutMinutes: e.target.value,
                          })
                        }
                        className="w-36 financial-value"
                      />
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-[var(--sa-border)] pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={sessionDraft === null}
                      onClick={() => {
                        setSessionDraft(null);
                        setFormError("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={sessionDraft === null}
                      onClick={handleSaveSession}
                      className="gap-1.5"
                    >
                      <Save size={14} />
                      <span>Save Changes</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 4. Application Preferences */}
            {activeSection === "preferences" && (
              <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
                <CardHeader className="border-b border-[var(--sa-border)] pb-3.5">
                  <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                    Application Preferences
                  </CardTitle>
                  <p className="text-xs text-[var(--sa-text-secondary)]">
                    Configure installation-level defaults without overriding
                    individual user theme selections.
                  </p>
                </CardHeader>
                <CardContent className="space-y-5 pt-5">
                  {/* Appearance Group */}
                  <div className="space-y-3">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Appearance
                    </p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor="sa-pref-theme">
                          Installation Default Theme
                        </Label>
                        <Select
                          value={displayedPrefs.defaultTheme}
                          onValueChange={(val) =>
                            setPrefsDraft({
                              ...displayedPrefs,
                              defaultTheme: val as DefaultThemePreference,
                            })
                          }
                        >
                          <SelectTrigger id="sa-pref-theme">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="system">System</SelectItem>
                            <SelectItem value="light">Light</SelectItem>
                            <SelectItem value="dark">Dark</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Your Active Browser Theme
                        </p>
                        <p className="mt-1 text-sm font-semibold capitalize text-[var(--sa-text-primary)]">
                          {theme ?? "system"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Regional Preferences Group */}
                  <div className="space-y-3 border-t border-[var(--sa-border)] pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Regional Preferences
                    </p>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div className="space-y-1.5">
                        <Label htmlFor="sa-pref-date">Date Format</Label>
                        <Select
                          value={displayedPrefs.dateFormat}
                          onValueChange={(val) =>
                            setPrefsDraft({
                              ...displayedPrefs,
                              dateFormat: val as DateDisplayFormat,
                            })
                          }
                        >
                          <SelectTrigger id="sa-pref-date">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="DD/MM/YYYY">
                              DD/MM/YYYY
                            </SelectItem>
                            <SelectItem value="MM/DD/YYYY">
                              MM/DD/YYYY
                            </SelectItem>
                            <SelectItem value="YYYY-MM-DD">
                              YYYY-MM-DD
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="sa-pref-time">Time Format</Label>
                        <Select
                          value={displayedPrefs.timeFormat}
                          onValueChange={(val) =>
                            setPrefsDraft({
                              ...displayedPrefs,
                              timeFormat: val as TimeDisplayFormat,
                            })
                          }
                        >
                          <SelectTrigger id="sa-pref-time">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="12h">
                              12-Hour (AM/PM)
                            </SelectItem>
                            <SelectItem value="24h">24-Hour</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-1.5">
                        <Label htmlFor="sa-pref-number">Number Format</Label>
                        <Select
                          value={displayedPrefs.numberFormat}
                          onValueChange={(val) =>
                            setPrefsDraft({
                              ...displayedPrefs,
                              numberFormat: val as NumberDisplayFormat,
                            })
                          }
                        >
                          <SelectTrigger id="sa-pref-number">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="en-IN">
                              Indian (1,00,000.00)
                            </SelectItem>
                            <SelectItem value="en-US">
                              International (100,000.00)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>

                  {/* Application Behavior Group */}
                  <div className="space-y-3 border-t border-[var(--sa-border)] pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Application Behavior
                    </p>
                    <div className="max-w-sm space-y-1.5">
                      <Label htmlFor="sa-pref-landing">
                        Default Landing Page
                      </Label>
                      <Select
                        value={displayedPrefs.defaultLandingPage}
                        onValueChange={(val) =>
                          setPrefsDraft({
                            ...displayedPrefs,
                            defaultLandingPage:
                              val as DefaultLandingPagePreference,
                          })
                        }
                      >
                        <SelectTrigger id="sa-pref-landing">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="/super-admin">
                            Super Admin Dashboard
                          </SelectItem>
                          <SelectItem value="/">Billing Counter</SelectItem>
                          <SelectItem value="/overview">
                            Billing Overview
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2 border-t border-[var(--sa-border)] pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={prefsDraft === null}
                      onClick={() => {
                        setPrefsDraft(null);
                        setFormError("");
                      }}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={prefsDraft === null}
                      onClick={handleSavePrefs}
                      className="gap-1.5"
                    >
                      <Save size={14} />
                      <span>Save Changes</span>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 5. Data Management */}
            {activeSection === "data" && (
              <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
                <CardHeader className="border-b border-[var(--sa-border)] pb-3.5">
                  <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                    Data Management
                  </CardTitle>
                  <p className="text-xs text-[var(--sa-text-secondary)]">
                    Browser Local Storage architecture and validated JSON
                    configuration backup.
                  </p>
                </CardHeader>
                <CardContent className="space-y-5 pt-5">
                  {/* Visible Prototype Storage Notice */}
                  <div
                    role="note"
                    className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
                  >
                    <AlertTriangle size={17} className="mt-0.5 shrink-0" />
                    <div className="space-y-1">
                      <p className="font-semibold">
                        Local Storage Prototype — Data is stored in this browser
                        and is not automatically synchronized across computers.
                      </p>
                      <p className="leading-relaxed">
                        All records are browser and device-specific. Different
                        computers do not share Local Storage; multi-computer
                        synchronization requires a backend and centralized
                        database. Local Storage is not a production backup
                        solution.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Current Persistence Mode
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                        Browser Local Storage
                      </p>
                    </div>
                    <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                      <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                        Cross-Device Synchronization
                      </p>
                      <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                        Not available (browser-local)
                      </p>
                    </div>
                  </div>

                  {/* Export Backup */}
                  <div className="flex flex-col gap-3 rounded-xl border border-[var(--sa-border)] bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-[#141619]">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-[var(--sa-text-primary)]">
                          Export Backup (JSON)
                        </p>
                        <Badge variant="outline">Format v1</Badge>
                      </div>
                      <p className="text-xs leading-relaxed text-[var(--sa-text-secondary)]">
                        Exports installation settings, capacity limits, feature
                        controls, roles, permissions, and password-free staff
                        summaries with an export timestamp. Never includes
                        passwords, hashes, or session tokens.
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleExportBackup}
                      className="shrink-0 gap-1.5 text-xs font-semibold"
                    >
                      <Download size={14} />
                      <span>Export Backup</span>
                    </Button>
                  </div>

                  {/* Restore Backup */}
                  <div className="flex flex-col gap-3 rounded-xl border border-[var(--sa-border)] bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:bg-[#141619]">
                    <div className="space-y-1">
                      <p className="text-sm font-semibold text-[var(--sa-text-primary)]">
                        Restore Configuration Backup
                      </p>
                      <p className="text-xs leading-relaxed text-[var(--sa-text-secondary)]">
                        Validates JSON format, backup version, and schema,
                        previews changes before applying, and saves a
                        pre-restore snapshot in session storage. Local staff
                        password credentials remain preserved.
                      </p>
                    </div>
                    <div>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        onChange={handleBackupFileSelected}
                        className="hidden"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => fileInputRef.current?.click()}
                        className="shrink-0 gap-1.5 text-xs font-semibold"
                      >
                        <Upload size={14} />
                        <span>Select Backup File</span>
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* 6. System Information */}
            {activeSection === "system" && (
              <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
                <CardHeader className="border-b border-[var(--sa-border)] pb-3.5">
                  <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                    System Information
                  </CardTitle>
                  <p className="text-xs text-[var(--sa-text-secondary)]">
                    Read-only runtime configuration and live installation usage.
                  </p>
                </CardHeader>
                <CardContent className="space-y-5 pt-5">
                  {/* Technical Information */}
                  <div className="space-y-2.5">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Technical &amp; Runtime Information
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Software Name
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                          {config.installation.softwareName}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Application Version
                        </p>
                        <p className="mt-1 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                          v{APPLICATION_VERSION}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Framework Version
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                          {FRAMEWORK_VERSION}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Deployment Type
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                          {config.installation.deploymentType}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Storage Mode
                        </p>
                        <p className="mt-1 text-sm font-semibold text-[var(--sa-text-primary)]">
                          Browser Local Storage
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Active Theme
                        </p>
                        <p className="mt-1 text-sm font-semibold capitalize text-[var(--sa-text-primary)]">
                          {theme ?? "system"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Installation Usage */}
                  <div className="space-y-2.5 border-t border-[var(--sa-border)] pt-4">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--sa-text-secondary)]">
                      Live Installation Usage
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Enabled Modules
                        </p>
                        <p className="mt-1 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                          {enabledModulesCount} / {moduleFeatures.length}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Total Staff Users
                        </p>
                        <p className="mt-1 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                          {users.length} / {maxUsersLimit}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Total Roles
                        </p>
                        <p className="mt-1 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                          {roles.length}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Custom Roles
                        </p>
                        <p className="mt-1 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                          {customRolesCount} / {maxCustomRolesLimit}
                        </p>
                      </div>
                      <div className="rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3 sm:col-span-2 dark:bg-[#141619]">
                        <p className="text-[11px] font-medium text-[var(--sa-text-secondary)]">
                          Installation Limits
                        </p>
                        <p className="mt-1 text-sm font-semibold financial-value text-[var(--sa-text-primary)]">
                          {maxUsersLimit} staff users · {maxCustomRolesLimit}{" "}
                          custom roles
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* Restore Preview & Confirmation Dialog */}
      <Dialog
        open={pendingRestore !== null}
        onOpenChange={(open) => {
          if (!open) setPendingRestore(null);
        }}
      >
        <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle className="text-base font-semibold text-[var(--sa-text-primary)]">
              Confirm Configuration Restore
            </DialogTitle>
            <DialogDescription className="text-xs text-[var(--sa-text-secondary)]">
              Review the validated backup summary before applying. A snapshot of
              your current configuration will be saved in session storage first.
            </DialogDescription>
          </DialogHeader>

          {pendingRestore && (
            <div className="space-y-2 rounded-xl border border-[var(--sa-border)] bg-slate-50/70 p-3.5 text-xs dark:bg-[#141619]">
              <p>
                <span className="font-semibold">Installation:</span>{" "}
                {pendingRestore.preview.installationName}
              </p>
              <p>
                <span className="font-semibold">Exported At:</span>{" "}
                {new Date(pendingRestore.preview.exportedAt).toLocaleString()}
              </p>
              <p className="financial-value">
                <span className="font-semibold">Enabled Features:</span>{" "}
                {pendingRestore.preview.enabledFeaturesCount} /{" "}
                {FEATURE_CATALOG.length}
              </p>
              <p className="financial-value">
                <span className="font-semibold">Limits:</span>{" "}
                {pendingRestore.preview.maxStaffUsers} staff users ·{" "}
                {pendingRestore.preview.maxCustomRoles} custom roles
              </p>
              <p className="financial-value">
                <span className="font-semibold">Custom Roles:</span>{" "}
                {pendingRestore.preview.customRolesCount}
              </p>
              <p className="text-[var(--sa-text-secondary)]">
                Staff user accounts (
                {pendingRestore.preview.staffUsersInSnapshot} in snapshot) and
                their password credentials remain preserved locally.
              </p>
            </div>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPendingRestore(null)}
            >
              Cancel
            </Button>
            <Button type="button" onClick={handleConfirmRestore}>
              Apply Restore
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
