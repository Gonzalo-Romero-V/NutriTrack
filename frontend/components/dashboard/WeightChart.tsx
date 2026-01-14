"use client";

import { useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { es } from "date-fns/locale";

interface WeightDataPoint {
  date: string;
  weight: number;
  height?: number;
}

interface WeightChartProps {
  data: WeightDataPoint[];
  height?: number;
}

export function WeightChart({ data, height = 300 }: WeightChartProps) {
  const [selectedMetric, setSelectedMetric] = useState<'weight' | 'height'>('weight');

  const chartData = data.map((point) => {
    const date = new Date(point.date);
    return {
      ...point,
      dateTimestamp: date.getTime(), // Timestamp numérico para escala proporcional
      dateFormatted: format(date, "d MMM", { locale: es }), // Para mostrar en labels
    };
  });

  // Filtrar datos que tienen la métrica seleccionada
  const filteredData = chartData.filter((point) => {
    if (selectedMetric === 'weight') {
      return point.weight > 0;
    } else {
      return point.height !== undefined && point.height > 0;
    }
  });

  const hasHeightData = chartData.some((point) => point.height !== undefined && point.height > 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle>Evolución de {selectedMetric === 'weight' ? 'peso' : 'talla'}</CardTitle>
          <div className="flex gap-2">
            <Button
              variant={selectedMetric === 'weight' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedMetric('weight')}
            >
              Peso
            </Button>
            <Button
              variant={selectedMetric === 'height' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedMetric('height')}
              disabled={!hasHeightData}
            >
              Talla
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        {filteredData.length === 0 ? (
          <div className="flex h-[300px] items-center justify-center text-neutral-500">
            {selectedMetric === 'weight' 
              ? 'No hay datos de peso disponibles'
              : 'No hay datos de talla disponibles'}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={height}>
            <LineChart data={filteredData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                type="number"
                dataKey="dateTimestamp"
                scale="time"
                domain={['dataMin', 'dataMax']}
                tickFormatter={(value) => {
                  const point = filteredData.find((d) => d.dateTimestamp === value);
                  return point ? point.dateFormatted : '';
                }}
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                label={{ 
                  value: selectedMetric === 'weight' ? "Peso (kg)" : "Talla (cm)", 
                  angle: -90, 
                  position: "insideLeft" 
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: "white",
                  border: "1px solid #e2e8f0",
                  borderRadius: "8px",
                }}
                labelFormatter={(value) => {
                  const point = filteredData.find((d) => d.dateTimestamp === Number(value));
                  return point
                    ? format(new Date(point.dateTimestamp), "d 'de' MMMM, yyyy", {
                        locale: es,
                      })
                    : '';
                }}
                formatter={(value: number) => [
                  `${value} ${selectedMetric === 'weight' ? 'kg' : 'cm'}`,
                  selectedMetric === 'weight' ? 'Peso' : 'Talla'
                ]}
              />
              <Line
                type="monotone"
                dataKey={selectedMetric}
                stroke="#57b1a5"
                strokeWidth={2}
                dot={{ fill: "#57b1a5", r: 4 }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}

