"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

export interface NutritionTableItem {
  element: string;
  portion: string;
  macro: "Carbohidrato" | "Proteína" | "Grasa" | "Fibra" | "Otro";
  calories: number;
}

export interface NutritionTableProps {
  title: string;
  items: NutritionTableItem[];
  className?: string;
}

export function NutritionTable({ title, items, className }: NutritionTableProps) {
  const totalCalories = items.reduce((sum, item) => sum + item.calories, 0);
  const macroTotals = items.reduce(
    (acc, item) => {
      acc[item.macro] = (acc[item.macro] || 0) + item.calories;
      return acc;
    },
    {} as Record<string, number>
  );

  const getMacroColor = (macro: string) => {
    switch (macro) {
      case "Carbohidrato":
        return "text-blue-600";
      case "Proteína":
        return "text-green-600";
      case "Grasa":
        return "text-orange-600";
      case "Fibra":
        return "text-purple-600";
      default:
        return "text-neutral-600";
    }
  };

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Elemento</TableHead>
                  <TableHead>Porción aproximada</TableHead>
                  <TableHead>Macro</TableHead>
                  <TableHead className="text-right">Calorías</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-neutral-500">
                      No hay elementos para mostrar
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((item, index) => (
                    <TableRow key={index}>
                      <TableCell className="font-medium">{item.element}</TableCell>
                      <TableCell className="text-neutral-600">{item.portion}</TableCell>
                      <TableCell>
                        <span className={getMacroColor(item.macro)}>{item.macro}</span>
                      </TableCell>
                      <TableCell className="text-right">{item.calories} kcal</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {items.length > 0 && (
            <div className="space-y-2 pt-4 border-t">
              <div className="flex justify-between items-center">
                <span className="font-semibold text-neutral-900">Total de calorías:</span>
                <span className="font-bold text-lg text-primary-600">{totalCalories} kcal</span>
              </div>
              {Object.keys(macroTotals).length > 0 && (
                <div className="flex flex-wrap gap-4 text-sm">
                  {Object.entries(macroTotals).map(([macro, calories]) => (
                    <div key={macro} className="flex items-center gap-1">
                      <span className={getMacroColor(macro)}>{macro}:</span>
                      <span className="font-medium">{calories} kcal</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

