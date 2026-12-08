"use client";

import Link from "next/link";
import { ArrowLeft, Clock } from "lucide-react";

import { PageHeader } from "@/components/common/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface SuperAdminComingSoonProps {
  title: string;
  description: string;
  targetPhase: string;
}

export function SuperAdminComingSoon({
  title,
  description,
  targetPhase,
}: SuperAdminComingSoonProps) {
  return (
    <div className="w-full space-y-6">
      <PageHeader
        title={title}
        description={description}
        icon={<Clock size={20} />}
        badge={<Badge variant="warning">{targetPhase}</Badge>}
        actions={
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link href="/super-admin">
              <ArrowLeft size={14} />
              <span>Back to Dashboard</span>
            </Link>
          </Button>
        }
      />

      <Card className="border-dashed border-slate-300 bg-white/80 dark:border-[#343A40] dark:bg-[#1E2226]">
        <CardContent className="flex flex-col items-start gap-3 p-6">
          <Badge variant="secondary">Coming in a Later Phase</Badge>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">
            {title} is scheduled for {targetPhase}.
          </p>
          <p className="max-w-2xl text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            Phase 02 focuses on the Super Admin Dashboard and Master Control
            Preview UI using mock data. Interactive management, persistence, and
            enforcement controls will be implemented after Phase 02 review.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
