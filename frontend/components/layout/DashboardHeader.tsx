"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale";

interface DashboardHeaderProps {
  title: string;
  subtitle?: string;
}

export function DashboardHeader({ title, subtitle }: DashboardHeaderProps) {
  const today = format(new Date(), "EEEE, d 'de' MMMM", { locale: es });

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-neutral-900">{title}</h1>
          {subtitle && (
            <p className="mt-2 text-sm text-neutral-600">{subtitle}</p>
          )}
        </div>
        <div className="text-right">
          <p className="text-sm font-medium text-neutral-700 capitalize">
            {today}
          </p>
        </div>
      </div>
    </div>
  );
}

