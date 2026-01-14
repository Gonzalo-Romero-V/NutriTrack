"use client";

import { useEffect, useState } from "react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";

interface CalorieBalanceDataPoint {
  date: string;
  balance: number;
}

interface CalorieBalanceChartProps {
  data: CalorieBalanceDataPoint[];
  height?: number;
}

export function CalorieBalanceChart({
  data,
  height = 300,
}: CalorieBalanceChartProps) {
  // Use useState to avoid hydration mismatch - format dates only on client
  const [chartData, setChartData] = useState<Array<CalorieBalanceDataPoint & { dateFormatted: string }>>([]);
  
  useEffect(() => {
    // Format dates only on client side to avoid hydration mismatch
    const formatted = data.map((point) => ({
      ...point,
      dateFormatted: format(parseISO(point.date + "T12:00:00"), "EEE", { locale: es }),
    }));
    setChartData(formatted);
  }, [data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Balance calórico semanal</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={height}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis
              dataKey="dateFormatted"
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
            />
            <YAxis
              stroke="#64748b"
              fontSize={12}
              tickLine={false}
              label={{ value: "Balance (kcal)", angle: -90, position: "insideLeft" }}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "white",
                border: "1px solid #e2e8f0",
                borderRadius: "8px",
              }}
              formatter={(value: number) => {
                const sign = value >= 0 ? "+" : "";
                const color = value >= 0 ? "#10b981" : "#ef4444";
                return [
                  <span key="value" style={{ color }}>
                    {sign}
                    {value} kcal
                  </span>,
                  "Balance",
                ];
              }}
            />
            <ReferenceLine y={0} stroke="#64748b" strokeDasharray="3 3" />
            <Line
              type="monotone"
              dataKey="balance"
              stroke="#57b1a5"
              strokeWidth={2}
              dot={{ fill: "#57b1a5", r: 4 }}
              activeDot={{ r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

