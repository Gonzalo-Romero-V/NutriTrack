"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatRelativeTime, calculateBMI, getBMIStatus, getLatestWeightAndHeight } from "@/lib/calculations";
import { Activity } from "lucide-react";
import Link from "next/link";
import { useWeightRecords, useCalorieEntries } from "@/hooks/use-mock-data";
import { format } from "date-fns";

interface PatientCardProps {
  patientId: string;
  patientName: string;
  age: number;
  gender: "MALE" | "FEMALE" | "OTHER";
  height: number;
  initialWeight?: number;
}

export function PatientCard({
  patientId,
  patientName,
  age,
  gender,
  height,
  initialWeight = 0,
}: PatientCardProps) {
  const { records } = useWeightRecords(patientId);
  const { entries } = useCalorieEntries(patientId);

  // Get latest weight and height using centralized function
  const { weight: latestWeight, height: latestHeight } = getLatestWeightAndHeight(
    records,
    height,
    initialWeight
  );
  const bmi = calculateBMI(latestWeight, latestHeight);
  const bmiStatus = bmi > 0 ? getBMIStatus(bmi) : null;

  // Use useState to avoid hydration mismatch - calculate today only on client
  const [today, setToday] = useState<string>("");
  const [calorieBalance, setCalorieBalance] = useState<number>(0);
  
  useEffect(() => {
    // Set today only on client side to avoid hydration mismatch
    const todayStr = format(new Date(), "yyyy-MM-dd");
    setToday(todayStr);
    const todayEntry = entries.find((e) => e.date.startsWith(todayStr));
    setCalorieBalance(todayEntry ? todayEntry.calories : 0);
  }, [entries]);

  // Get last activity date
  const lastActivityDate =
    records.length > 0 ? records[records.length - 1].date : null;

  return (
    <Card className="transition-all hover:shadow-md">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-lg font-bold text-neutral-900">
              {patientName}
            </h3>
            <p className="mt-1 text-sm text-neutral-500">
              {age} años • {gender === "MALE" ? "Masculino" : gender === "FEMALE" ? "Femenino" : "Otro"}
            </p>
          </div>
          <Badge variant="success">Activo</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-neutral-500">IMC actual</p>
              <div className="mt-1 flex items-baseline gap-2">
                <p className="text-2xl font-bold text-neutral-900">
                  {bmi > 0 ? bmi.toFixed(1) : "—"}
                </p>
                {bmiStatus && (
                  <Badge variant={bmiStatus.color} className="text-xs">
                    {bmiStatus.label}
                  </Badge>
                )}
              </div>
            </div>
            <div>
              <p className="text-xs text-neutral-500">Peso actual</p>
              <p className="mt-1 text-2xl font-bold text-neutral-900">
                {latestWeight > 0 ? `${latestWeight.toFixed(1)} kg` : "—"}
              </p>
            </div>
          </div>

          {/* Balance calórico */}
          {calorieBalance > 0 && (
            <div className="flex items-center gap-2 rounded-lg bg-neutral-50 p-3">
              <Activity className="h-4 w-4 text-primary-500" />
              <div className="flex-1">
                <p className="text-xs text-neutral-600">Balance calórico hoy</p>
                <p className="text-sm font-semibold text-neutral-900">
                  {calorieBalance > 0 ? "+" : ""}
                  {calorieBalance} kcal
                </p>
              </div>
            </div>
          )}

          {/* Last activity */}
          {lastActivityDate && (
            <p className="text-xs text-neutral-500">
              Última actividad: {formatRelativeTime(lastActivityDate)}
            </p>
          )}

          {/* Actions */}
          <Link href={`/dashboard/paciente/${patientId}`}>
            <Button className="w-full">Ver detalle</Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

