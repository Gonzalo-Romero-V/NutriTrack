"use client";

import { cn } from "@/lib/utils";

interface ProgressIndicatorProps {
  currentStep: number;
  totalSteps: number;
  labels?: string[];
}

export function ProgressIndicator({
  currentStep,
  totalSteps,
  labels,
}: ProgressIndicatorProps) {
  return (
    <div className="mb-8">
      {/* Step labels */}
      {labels && (
        <div className="mb-4 flex justify-between">
          {labels.map((label, index) => (
            <div
              key={index}
              className={cn(
                "text-sm font-medium",
                index + 1 <= currentStep
                  ? "text-primary-600"
                  : "text-neutral-500"
              )}
            >
              {label}
            </div>
          ))}
        </div>
      )}

      {/* Progress bar */}
      <div className="relative h-2 w-full overflow-hidden rounded-full bg-neutral-200">
        <div
          className="h-full bg-primary-500 transition-all duration-300"
          style={{ width: `${(currentStep / totalSteps) * 100}%` }}
        />
      </div>

      {/* Step indicator */}
      <div className="mt-2 text-center text-sm text-neutral-600">
        Paso {currentStep} de {totalSteps}
      </div>
    </div>
  );
}

