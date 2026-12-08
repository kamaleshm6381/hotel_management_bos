"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, ShieldAlert } from "lucide-react";

import { UserManagementWorkspace } from "@/components/users/user-management-workspace";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { usePermission } from "@/hooks/use-permission";
import { useAuthStore } from "@/stores/auth.store";

export function RestaurantUsersPage() {
  const user = useAuthStore((s) => s.user);
  const loaded = useAuthStore((s) => s.loaded);
  const loadUser = useAuthStore((s) => s.loadUser);
  const canViewStaff = usePermission("staff.view");

  useEffect(() => {
    if (!loaded) {
      loadUser();
    }
  }, [loaded, loadUser]);

  const canManageUsers = Boolean(user) && canViewStaff;

  if (!loaded) {
    return null;
  }

  if (!canManageUsers) {
    return (
      <Card className="border-slate-200/90 bg-white dark:border-[#343A40] dark:bg-[#1E2226]">
        <CardContent className="flex flex-col items-start gap-3 p-6">
          <div className="flex items-center gap-2 text-red-700 dark:text-red-400">
            <ShieldAlert size={18} />
            <h1 className="text-base font-bold">
              Owner / Administrator Access Required
            </h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Staff User Management is restricted to Restaurant Owner or Admin
            accounts.
          </p>
          <div className="flex items-center gap-2 pt-1">
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/overview">
                <ArrowLeft size={14} />
                <span>Back to Overview</span>
              </Link>
            </Button>
            {!user && (
              <Button asChild size="sm">
                <Link href="/login">Sign In</Link>
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  return <UserManagementWorkspace canConfigureLimit={false} />;
}
