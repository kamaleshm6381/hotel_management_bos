"use client";

import Link from "next/link";
import { ArrowLeft, LogIn, LogOut, ShieldAlert } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { StoredFeatureConfig } from "@/features/features/feature-controls.types";
import { getDefaultPermittedRoute } from "@/features/permissions/permission-utils";
import type { RoleRecord } from "@/features/roles/role-management.types";
import type { AuthUser } from "@/stores/auth.store";

interface AccessDeniedProps {
  user: AuthUser | null;
  roles: RoleRecord[];
  featureConfig?: StoredFeatureConfig;
  disabledBySuperAdmin?: boolean;
  pathname: string;
  onLogout?: () => void;
}

export function AccessDenied({
  user,
  roles,
  featureConfig,
  disabledBySuperAdmin = false,
  pathname,
  onLogout,
}: AccessDeniedProps) {
  const fallbackRoute = user
    ? getDefaultPermittedRoute(user, roles, featureConfig)
    : null;

  return (
    <div className="flex flex-1 items-center justify-center p-4 sm:p-6">
      <Card className="w-full max-w-lg border-slate-200/90 bg-white shadow-sm dark:border-[#343A40] dark:bg-[#1E2226]">
        <CardContent className="flex flex-col items-start gap-4 p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-50 text-[#991B1B] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-400">
              <ShieldAlert size={22} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                  {disabledBySuperAdmin ? "Module Disabled" : "Access Denied"}
                </h1>
                <Badge variant="danger">
                  {disabledBySuperAdmin ? "Disabled by Super Admin" : "403 · Restricted"}
                </Badge>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Route: <code className="font-mono">{pathname}</code>
              </p>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {disabledBySuperAdmin ? (
              "This module has been disabled at the installation level by the Super Admin. Restaurant roles cannot override this restriction."
            ) : user ? (
              <>
                Your current role (
                <span className="font-semibold text-slate-900 dark:text-white">
                  {user.role || "Unassigned"}
                </span>
                ) does not have permission to view this page. Contact your
                Super Admin or Restaurant Owner to request access.
              </>
            ) : (
              "You must sign in with an authorized account to access this page."
            )}
          </p>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {fallbackRoute && fallbackRoute !== pathname && (
              <Button
                asChild
                size="sm"
                className="gap-1.5 bg-[#991B1B] text-white hover:bg-[#7A1216] dark:bg-[#B91C1C]"
              >
                <Link href={fallbackRoute}>
                  <ArrowLeft size={14} />
                  <span>Go to Permitted Workspace</span>
                </Link>
              </Button>
            )}

            {!user ? (
              <Button
                asChild
                size="sm"
                className="gap-1.5 bg-[#991B1B] text-white hover:bg-[#7A1216] dark:bg-[#B91C1C]"
              >
                <Link href="/login">
                  <LogIn size={14} />
                  <span>Sign In</span>
                </Link>
              </Button>
            ) : (
              onLogout && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={onLogout}
                  className="gap-1.5"
                >
                  <LogOut size={14} />
                  <span>Switch Account</span>
                </Button>
              )
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
