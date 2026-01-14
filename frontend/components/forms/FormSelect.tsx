"use client";

import * as React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export interface FormSelectProps {
  label: string;
  value?: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  error?: string;
  helperText?: string;
  placeholder?: string;
  disabled?: boolean;
  id?: string;
}

export function FormSelect({
  label,
  value,
  onValueChange,
  options,
  error,
  helperText,
  placeholder = "Selecciona una opción",
  disabled,
  id,
}: FormSelectProps) {
  const selectId = id || `select-${label.toLowerCase().replace(/\s+/g, "-")}`;

  return (
    <div className="space-y-2">
      <Label htmlFor={selectId}>{label}</Label>
      <Select
        value={value}
        onValueChange={onValueChange}
        disabled={disabled}
      >
        <SelectTrigger
          id={selectId}
          className={cn(
            error && "border-error-500 focus:ring-error-500"
          )}
          aria-invalid={error ? "true" : "false"}
          aria-describedby={error ? `${selectId}-error` : helperText ? `${selectId}-helper` : undefined}
        >
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {error && (
        <p id={`${selectId}-error`} className="text-sm text-error-500" role="alert">
          {error}
        </p>
      )}
      {helperText && !error && (
        <p id={`${selectId}-helper`} className="text-sm text-neutral-600">
          {helperText}
        </p>
      )}
    </div>
  );
}

