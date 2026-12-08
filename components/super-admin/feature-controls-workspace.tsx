"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Package,
  PowerOff,
  Receipt,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { ConfirmAction } from "@/components/common/confirm-action";
import { PageHeader } from "@/components/common/page-header";
import { StatCard } from "@/components/common/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { FEATURE_CATALOG } from "@/features/features/feature-catalog";
import type {
  FeatureDefinition,
  FeatureId,
} from "@/features/features/feature-controls.types";
import { cn } from "@/lib/utils";
import { useFeatureControlsStore } from "@/stores/feature-controls.store";

const FEATURE_ICON_MAP: Record<
  FeatureId,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  billing_pos: Receipt,
  menu_management: UtensilsCrossed,
  inventory: Package,
  reports: BarChart3,
  csv_export: FileSpreadsheet,
  pdf_export: FileText,
};

export function FeatureControlsWorkspace() {
  const config = useFeatureControlsStore((s) => s.config);
  const loaded = useFeatureControlsStore((s) => s.loaded);
  const loadFeatures = useFeatureControlsStore((s) => s.loadFeatures);
  const setFeatureEnabled = useFeatureControlsStore(
    (s) => s.setFeatureEnabled
  );
  const resetFeaturesToDefault = useFeatureControlsStore(
    (s) => s.resetFeaturesToDefault
  );

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "enabled" | "disabled"
  >("all");
  const [pendingDisableFeature, setPendingDisableFeature] =
    useState<FeatureDefinition | null>(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  useEffect(() => {
    if (!loaded) {
      loadFeatures();
    }
  }, [loaded, loadFeatures]);

  const metrics = useMemo(() => {
    let enabledCount = 0;
    let disabledCount = 0;
    let totalModulesCount = 0;
    let enabledModulesCount = 0;

    for (const def of FEATURE_CATALOG) {
      const isEnabled = config.features[def.id]?.enabled ?? def.defaultEnabled;
      if (isEnabled) {
        enabledCount++;
      } else {
        disabledCount++;
      }
      if (def.category === "module") {
        totalModulesCount++;
        if (isEnabled) {
          enabledModulesCount++;
        }
      }
    }

    return {
      total: FEATURE_CATALOG.length,
      enabledCount,
      disabledCount,
      totalModulesCount,
      enabledModulesCount,
    };
  }, [config]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || statusFilter !== "all";

  const filteredFeatures = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return FEATURE_CATALOG.filter((def) => {
      const isEnabled = config.features[def.id]?.enabled ?? def.defaultEnabled;
      if (statusFilter === "enabled" && !isEnabled) return false;
      if (statusFilter === "disabled" && isEnabled) return false;
      if (query) {
        const matchesName = def.name.toLowerCase().includes(query);
        const matchesDesc = def.description.toLowerCase().includes(query);
        if (!matchesName && !matchesDesc) return false;
      }
      return true;
    });
  }, [config, searchQuery, statusFilter]);

  const moduleFeatures = useMemo(
    () => filteredFeatures.filter((f) => f.category === "module"),
    [filteredFeatures]
  );
  const exportFeatures = useMemo(
    () => filteredFeatures.filter((f) => f.category === "export"),
    [filteredFeatures]
  );

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
  };

  const handleToggleRequest = (
    def: FeatureDefinition,
    nextEnabled: boolean
  ) => {
    if (!nextEnabled) {
      setPendingDisableFeature(def);
      return;
    }

    const result = setFeatureEnabled(def.id, true);
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
  };

  const handleConfirmDisable = () => {
    if (!pendingDisableFeature) return;
    const result = setFeatureEnabled(pendingDisableFeature.id, false);
    if (result.success) {
      toast.info(result.message);
    } else {
      toast.error(result.message);
    }
    setPendingDisableFeature(null);
  };

  const handleConfirmReset = () => {
    const result = resetFeaturesToDefault();
    if (result.success) {
      toast.success(result.message);
    } else {
      toast.error(result.message);
    }
    setConfirmResetOpen(false);
  };

  const renderFeatureCard = (def: FeatureDefinition) => {
    const stateEntry = config.features[def.id];
    const isEnabled = stateEntry?.enabled ?? def.defaultEnabled;
    const Icon = FEATURE_ICON_MAP[def.id] ?? SlidersHorizontal;

    return (
      <div
        key={def.id}
        className={cn(
          "flex h-full flex-col justify-between gap-4 rounded-xl border p-4 transition-colors duration-150 motion-reduce:transition-none",
          isEnabled
            ? "border-[var(--sa-border)] bg-[var(--sa-surface-card)]"
            : "border-slate-200/80 bg-slate-50/70 dark:border-[#343A40] dark:bg-[#141619]"
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <div
              className={cn(
                "mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border",
                isEnabled
                  ? "border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400"
                  : "border-slate-200 bg-slate-100 text-slate-500 dark:border-[#343A40] dark:bg-[#252A30] dark:text-slate-400"
              )}
            >
              <Icon size={18} />
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-[var(--sa-text-primary)]">
                  {def.name}
                </p>
                <Badge variant={isEnabled ? "success" : "danger"}>
                  {isEnabled ? "Enabled" : "Disabled"}
                </Badge>
              </div>
              <p className="text-xs leading-relaxed text-[var(--sa-text-secondary)]">
                {def.description}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center pt-0.5">
            <Switch
              aria-label={`Toggle ${def.name}`}
              checked={isEnabled}
              onCheckedChange={(checked) => handleToggleRequest(def, checked)}
              className="data-[state=checked]:bg-[#A11D20] dark:data-[state=checked]:bg-[#B91C1C]"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--sa-border)]/70 pt-2.5 text-[11px] text-[var(--sa-text-secondary)]">
          <span>
            {stateEntry?.updatedAt
              ? `Updated ${new Date(stateEntry.updatedAt).toLocaleString()}`
              : "Default configuration"}
          </span>
          <span
            className={cn(
              "font-medium",
              isEnabled
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-red-600 dark:text-red-400"
            )}
          >
            {isEnabled ? "Active" : "Blocked"}
          </span>
        </div>
      </div>
    );
  };

  return (
    <div className="w-full space-y-5 sm:space-y-6">
      <PageHeader
        title="Feature Controls"
        description="Manage which modules and capabilities are available in this restaurant installation."
        icon={<SlidersHorizontal size={20} />}
        badge={
          <Badge
            variant={metrics.disabledCount > 0 ? "warning" : "brand"}
            className="financial-value"
          >
            {metrics.enabledCount} Enabled · {metrics.disabledCount} Disabled
          </Badge>
        }
        actions={
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmResetOpen(true)}
            className="gap-1.5 text-xs font-semibold"
          >
            <RotateCcw size={14} />
            <span>Reset All to Enabled</span>
          </Button>
        }
      />

      {/* Feature Overview Summary KPI Cards */}
      <section aria-label="Feature Summary Metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Features"
            value={metrics.total}
            subtitle="Modules & export controls configured"
            icon={SlidersHorizontal}
            tone="brand"
          />
          <StatCard
            title="Enabled Features"
            value={metrics.enabledCount}
            subtitle="Available to authorized restaurant roles"
            icon={CheckCircle2}
            tone="success"
          />
          <StatCard
            title="Disabled Features"
            value={metrics.disabledCount}
            subtitle="Blocked across the entire installation"
            icon={PowerOff}
            tone={metrics.disabledCount > 0 ? "danger" : "neutral"}
          />
          <StatCard
            title="Available Modules"
            value={`${metrics.enabledModulesCount} / ${metrics.totalModulesCount}`}
            subtitle="Core application modules enabled"
            icon={Boxes}
            tone={
              metrics.enabledModulesCount < metrics.totalModulesCount
                ? "warning"
                : "info"
            }
          />
        </div>
      </section>

      {/* Active Restrictions Warning */}
      {metrics.disabledCount > 0 && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-200"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">Installation Restrictions Active</p>
            <p className="mt-0.5">
              {metrics.disabledCount}{" "}
              {metrics.disabledCount === 1 ? "feature is" : "features are"}{" "}
              currently disabled. Disabled modules are hidden from the
              restaurant sidebar and blocked on direct route access, overriding
              all Restaurant Owner and custom role permissions.
            </p>
          </div>
        </div>
      )}

      {/* Search & Status Filter Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search modules or exports..."
              aria-label="Search installation features"
              className="h-9 bg-[var(--sa-surface-card)] pl-8 text-xs"
            />
          </div>

          <Select
            value={statusFilter}
            onValueChange={(val) =>
              setStatusFilter(val as "all" | "enabled" | "disabled")
            }
          >
            <SelectTrigger
              aria-label="Filter features by status"
              className="h-9 w-full bg-[var(--sa-surface-card)] text-xs sm:w-40"
            >
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="enabled">Enabled Only</SelectItem>
              <SelectItem value="disabled">Disabled Only</SelectItem>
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
      </div>

      {!loaded ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-[var(--sa-text-secondary)]">
          <Loader2 size={16} className="animate-spin text-[#A11D20]" />
          <span>Loading installation feature configuration...</span>
        </div>
      ) : filteredFeatures.length === 0 ? (
        <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)]">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <SlidersHorizontal size={22} className="text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-[var(--sa-text-primary)]">
              No matching features found
            </p>
            <p className="mt-1 text-xs text-[var(--sa-text-secondary)]">
              Try clearing your search query or status filter.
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
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-5 sm:space-y-6">
          {/* Section A: Module Availability */}
          {moduleFeatures.length > 0 && (
            <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
              <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
                    <Boxes size={16} />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                      Module Availability
                    </CardTitle>
                    <p className="text-xs text-[var(--sa-text-secondary)]">
                      Enable or disable core restaurant modules across routes,
                      navigation, and permissions.
                    </p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="financial-value self-start sm:self-auto"
                >
                  {moduleFeatures.length}{" "}
                  {moduleFeatures.length === 1 ? "Module" : "Modules"}
                </Badge>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-2">
                {moduleFeatures.map(renderFeatureCard)}
              </CardContent>
            </Card>
          )}

          {/* Section B: Export Availability */}
          {exportFeatures.length > 0 && (
            <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
              <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50 text-blue-700 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-400">
                    <Download size={16} />
                  </div>
                  <div>
                    <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
                      Export Availability
                    </CardTitle>
                    <p className="text-xs text-[var(--sa-text-secondary)]">
                      Control file download capabilities only; Reports remain
                      accessible even when exports are disabled.
                    </p>
                  </div>
                </div>
                <Badge
                  variant="outline"
                  className="financial-value self-start sm:self-auto"
                >
                  {exportFeatures.length}{" "}
                  {exportFeatures.length === 1 ? "Export" : "Exports"}
                </Badge>
              </CardHeader>
              <CardContent className="grid grid-cols-1 gap-4 pt-4 md:grid-cols-2">
                {exportFeatures.map(renderFeatureCard)}
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <ConfirmAction
        open={pendingDisableFeature !== null}
        onOpenChange={(open) => {
          if (!open) setPendingDisableFeature(null);
        }}
        title={
          pendingDisableFeature
            ? `Disable ${pendingDisableFeature.name}?`
            : "Disable Feature?"
        }
        description={pendingDisableFeature?.disableWarning ?? ""}
        confirmText="Disable Feature"
        destructive
        onConfirm={handleConfirmDisable}
      />

      <ConfirmAction
        open={confirmResetOpen}
        onOpenChange={setConfirmResetOpen}
        title="Reset All Features to Enabled?"
        description="This will re-enable all installation modules and export options (CSV and PDF)."
        confirmText="Reset Features"
        onConfirm={handleConfirmReset}
      />
    </div>
  );
}
