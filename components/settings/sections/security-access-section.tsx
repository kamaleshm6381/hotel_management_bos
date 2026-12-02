"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Lock, LogIn, Shield, ShieldAlert, UserCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth.store";
import {
  SettingsNoticeBanner,
  SettingsSectionCard,
} from "@/components/settings/settings-section-shell";

const ROLE_MATRIX = [
  {
    role: "Admin (admin login)",
    access: "Full Access",
    permissions:
      "Billing Counter, Menu Management, Inventory & Movements, Bill History, Notifications, Settings & Data Reset",
  },
  {
    role: "Counter Staff (standard login)",
    access: "Counter UI Access",
    permissions:
      "Billing Counter, Menu lookup, Inventory viewing, Bill History reprinting, and Display preferences",
  },
];

export function SecurityAccessSection() {
  const user = useAuthStore((state) => state.user);
  const loaded = useAuthStore((state) => state.loaded);
  const loadUser = useAuthStore((state) => state.loadUser);

  useEffect(() => {
    if (!loaded) {
      loadUser();
    }
  }, [loaded, loadUser]);

  return (
    <SettingsSectionCard
      title="Security & Access"
      description="Inspect active browser session state, role scope, and authentication capabilities."
      icon={<Shield size={17} />}
      badge={
        <Badge variant="secondary" className="font-semibold">
          Frontend Demo Session
        </Badge>
      }
    >
      <SettingsNoticeBanner
        tone="info"
        title="Client-Only Session Storage"
        description="Authentication currently runs in browser storage (hotel-billing-auth-user) for POS demo workflows without a backend identity server. Features requiring server enforcement are intentionally marked unavailable."
      />

      {/* Current Operator Session Card */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-slate-50/75 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-[#A11D20] dark:border-[#343A40] dark:bg-[#1E2226] dark:text-red-400">
            <UserCheck size={18} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Active Operator:{" "}
                {user ? user.name || user.username : "Guest / Not Signed In"}
              </p>
              <Badge variant={user?.role === "Admin" ? "brand" : "secondary"}>
                {user?.role || "No Active Sign-In"}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {user
                ? "Signed in locally via EveryKadai counter login."
                : "Sign in at /login to record your counter operator identity."}
            </p>
          </div>
        </div>

        <Button
          asChild
          variant="outline"
          size="sm"
          className="h-9 shrink-0 gap-1.5 text-xs font-semibold focus-visible:ring-[#A11D20]"
        >
          <Link href="/login">
            <LogIn size={14} />
            <span>{user ? "Switch Account" : "Open Login"}</span>
          </Link>
        </Button>
      </div>

      {/* Role & Permission Overview */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Role &amp; Permission Overview
        </h3>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {ROLE_MATRIX.map((entry) => (
            <div
              key={entry.role}
              className="rounded-xl border border-slate-200/80 bg-white p-4 dark:border-[#343A40] dark:bg-[#1E2226]"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900 dark:text-white">
                  {entry.role}
                </p>
                <Badge variant="outline" className="text-[10.5px]">
                  {entry.access}
                </Badge>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                {entry.permissions}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Unavailable Security Controls (Honest Empty/Unavailable States) */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          Server-Enforced Controls
        </h3>

        <div className="space-y-2.5">
          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
            <div className="flex items-start gap-2.5">
              <ShieldAlert
                size={16}
                className="mt-0.5 shrink-0 text-slate-400"
              />
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Automatic Session Timeout Lock
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Idle auto-lock timers are not supported in the current local-storage prototype.
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="shrink-0 self-start sm:self-center">
              Unavailable
            </Badge>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50/60 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-[#343A40] dark:bg-[#141619]">
            <div className="flex items-start gap-2.5">
              <Lock size={16} className="mt-0.5 shrink-0 text-slate-400" />
              <div>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                  Cashier Quick PIN &amp; Password Policy
                </p>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Requires backend authentication and encrypted credential verification.
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="shrink-0 self-start sm:self-center">
              Unavailable
            </Badge>
          </div>
        </div>
      </div>
    </SettingsSectionCard>
  );
}
