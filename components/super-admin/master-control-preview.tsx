"use client";

import { Lock, Shield, SlidersHorizontal, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type {
  InstallationControlBadgeStatus,
  InstallationControlCategory,
} from "@/features/super-admin/super-admin.mock";

const CATEGORY_ICON_MAP: Record<
  string,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  "user-limits": Users,
  "feature-availability": SlidersHorizontal,
  "installation-controls": Lock,
};

const STATUS_BADGE_VARIANT: Record<
  InstallationControlBadgeStatus,
  "success" | "danger" | "warning"
> = {
  Enabled: "success",
  Disabled: "danger",
  Prototype: "warning",
};

interface MasterControlPreviewProps {
  categories: InstallationControlCategory[];
}

export function MasterControlPreview({
  categories,
}: MasterControlPreviewProps) {
  return (
    <Card className="border-[var(--sa-border)] bg-[var(--sa-surface-card)] shadow-2xs">
      <CardHeader className="flex flex-col gap-2 border-b border-[var(--sa-border)] pb-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-red-200/70 bg-red-50 text-[#A11D20] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
            <Shield size={16} />
          </div>
          <div>
            <CardTitle className="text-base font-semibold tracking-tight text-[var(--sa-text-primary)]">
              Installation Controls
            </CardTitle>
            <p className="mt-0.5 text-xs text-[var(--sa-text-secondary)]">
              Manage the configuration, feature availability, and usage limits
              for this EveryKadai installation.
            </p>
          </div>
        </div>

        <Badge variant="warning" className="self-start sm:self-auto">
          Display-Only Preview
        </Badge>
      </CardHeader>

      <CardContent className="grid grid-cols-1 gap-4 pt-4 lg:grid-cols-3">
        {categories.map((category) => {
          const Icon = CATEGORY_ICON_MAP[category.id] ?? Shield;
          return (
            <div
              key={category.id}
              className="flex flex-col rounded-xl border border-[var(--sa-border)] bg-slate-50/60 p-4 dark:bg-[#141619]"
            >
              <div className="mb-2.5 flex items-center gap-2">
                <Icon
                  size={15}
                  className="shrink-0 text-[#A11D20] dark:text-red-400"
                />
                <h3 className="text-sm font-semibold text-[var(--sa-text-primary)]">
                  {category.title}
                </h3>
              </div>
              <p className="mb-3 text-xs text-[var(--sa-text-secondary)]">
                {category.description}
              </p>

              <div className="space-y-2.5">
                {category.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-2.5 rounded-lg border border-slate-200/80 bg-white px-3 py-2.5 dark:border-[#343A40] dark:bg-[#1E2226]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {item.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                        {item.detail}
                      </p>
                    </div>
                    <Badge
                      variant={STATUS_BADGE_VARIANT[item.status]}
                      className="shrink-0"
                    >
                      {item.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
