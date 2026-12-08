"use client";

import type { LucideIcon } from "lucide-react";
import { StatCard, type StatTone } from "@/components/common/stat-card";

interface SuperAdminStatCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  tone?: StatTone;
  footer?: React.ReactNode;
}

export function SuperAdminStatCard({
  title,
  value,
  subtitle,
  icon,
  tone = "brand",
  footer,
}: SuperAdminStatCardProps) {
  return (
    <StatCard
      title={title}
      value={value}
      subtitle={subtitle}
      icon={icon}
      tone={tone}
      footer={footer}
    />
  );
}
