"use client";

import { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  unit?: string;
  icon: LucideIcon;
  iconColor?: "primary" | "success" | "warning" | "error" | "info";
  subtitle?: string;
  badge?: {
    label: string;
    variant: "default" | "secondary" | "success" | "warning" | "error";
  };
  className?: string;
}

const iconColorClasses = {
  primary: "text-primary-500",
  success: "text-success-500",
  warning: "text-warning-500",
  error: "text-error-500",
  info: "text-info-500",
};

export function MetricCard({
  title,
  value,
  unit,
  icon: Icon,
  iconColor = "primary",
  subtitle,
  badge,
  className,
}: MetricCardProps) {
  return (
    <Card className={cn("", className)}>
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <p className="text-sm font-medium text-neutral-500">{title}</p>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-3xl font-bold text-neutral-900">
                {typeof value === "number" ? value.toLocaleString("es-ES") : value}
              </p>
              {unit && (
                <span className="text-lg text-neutral-500">{unit}</span>
              )}
            </div>
            {subtitle && (
              <p className="mt-1 text-xs text-neutral-500">{subtitle}</p>
            )}
            {badge && (
              <div className="mt-3">
                <Badge variant={badge.variant}>{badge.label}</Badge>
              </div>
            )}
          </div>
          <div
            className={cn(
              "rounded-lg bg-neutral-50 p-3",
              iconColorClasses[iconColor]
            )}
          >
            <Icon className="h-6 w-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

