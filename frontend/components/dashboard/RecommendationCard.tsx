"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeTime } from "@/lib/calculations";
import { MessageSquare, Sparkles } from "lucide-react";
import Link from "next/link";

interface RecommendationCardProps {
  id: string;
  title: string;
  content: string;
  type: "NUTRITIONIST" | "AI";
  date: string;
  read?: boolean;
  compact?: boolean;
  onMarkAsRead?: (id: string) => void;
}

export function RecommendationCard({
  id,
  title,
  content,
  type,
  date,
  read = false,
  compact = false,
  onMarkAsRead,
}: RecommendationCardProps) {
  const truncatedContent = compact
    ? content.length > 100
      ? content.substring(0, 100) + "..."
      : content
    : content;

  return (
    <Card
      className={`transition-all ${
        !read
          ? "border-l-4 border-l-primary-500 bg-primary-50"
          : "border-l-4 border-l-transparent"
      }`}
    >
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="mb-2 flex items-center gap-2">
              <Badge
                variant={type === "NUTRITIONIST" ? "default" : "secondary"}
              >
                {type === "NUTRITIONIST" ? (
                  <>
                    <MessageSquare className="mr-1 h-3 w-3" />
                    Nutricionista
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-1 h-3 w-3" />
                    IA
                  </>
                )}
              </Badge>
              <span className="text-xs text-neutral-600">
                {formatRelativeTime(date)}
              </span>
            </div>
            <h3 className="text-lg font-semibold text-neutral-900">{title}</h3>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-neutral-700 whitespace-pre-wrap">
          {truncatedContent}
        </p>
        {compact && (
          <div className="mt-4 flex items-center justify-between">
            <Link href="/dashboard/recomendaciones">
              <Button variant="link" size="sm">
                Leer más
              </Button>
            </Link>
            {!read && onMarkAsRead && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onMarkAsRead(id)}
              >
                Marcar como leída
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

