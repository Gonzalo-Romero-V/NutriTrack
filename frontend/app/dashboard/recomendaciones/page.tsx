"use client";

import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { DashboardHeader } from "@/components/layout/DashboardHeader";
import { RecommendationCard } from "@/components/dashboard/RecommendationCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/hooks/use-mock-data";
import { useRecommendations } from "@/hooks/use-mock-data";

type FilterType = "ALL" | "NUTRITIONIST" | "AI";

export default function RecomendacionesPage() {
  const { user } = useCurrentUser();
  const [filter, setFilter] = useState<FilterType>("ALL");
  const { recommendations, markAsRead } = useRecommendations(
    user?.id,
    filter
  );

  return (
    <DashboardLayout>
      <DashboardHeader
        title="Recomendaciones"
        subtitle="Sugerencias de tu nutricionista y asistidas por IA"
      />

      {/* Filters */}
      <div className="mb-6 flex gap-2">
        <Button
          variant={filter === "ALL" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("ALL")}
        >
          Todas
        </Button>
        <Button
          variant={filter === "NUTRITIONIST" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("NUTRITIONIST")}
        >
          Nutricionista
        </Button>
        <Button
          variant={filter === "AI" ? "default" : "outline"}
          size="sm"
          onClick={() => setFilter("AI")}
        >
          IA
        </Button>
      </div>

      {/* Recommendations List */}
      {recommendations.length > 0 ? (
        <div className="space-y-4">
          {recommendations.map((rec) => (
            <RecommendationCard
              key={rec.id}
              {...rec}
              onMarkAsRead={markAsRead}
            />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border border-neutral-200 bg-neutral-50 p-12 text-center">
          <p className="text-neutral-600">
            Aún no tienes recomendaciones. Tu nutricionista te enviará
            recomendaciones personalizadas.
          </p>
        </div>
      )}
    </DashboardLayout>
  );
}

