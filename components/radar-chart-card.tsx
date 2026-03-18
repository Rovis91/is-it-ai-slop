"use client";

import {
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { CategoryResult } from "@/lib/types";

interface RadarChartCardProps {
  categories: CategoryResult[];
  animate?: boolean;
}

function scoreColor(score: number): string {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#f59e0b";
  if (score >= 40) return "#f97316";
  return "#ef4444";
}

interface AxisTickProps {
  x: number;
  y: number;
  payload: { value: string; index: number };
  categories: CategoryResult[];
}

function CustomAxisTick({ x, y, payload, categories }: AxisTickProps) {
  const cat = categories[payload.index];
  const label = cat?.label === "AI Slop Quality" ? "AI Quality" : cat?.label ?? payload.value;
  const color = cat ? scoreColor(cat.score) : "currentColor";

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        textAnchor="middle"
        dy={-10}
        fontSize={13}
        fill="currentColor"
        className="text-foreground"
      >
        {label}
      </text>
      <text
        textAnchor="middle"
        dy={6}
        fontSize={12}
        fontWeight={700}
        fill={color}
      >
        {cat?.score}
      </text>
    </g>
  );
}

export function RadarChartCard({ categories, animate = false }: RadarChartCardProps) {
  const data = categories.map((cat) => ({
    subject: cat.label,
    score: cat.score,
    fullMark: 100,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-center">Category Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="mx-auto h-[360px] w-full max-w-[420px]">
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart data={data} cx="50%" cy="50%" outerRadius="65%">
              <PolarGrid />
              <PolarAngleAxis
                dataKey="subject"
                tick={(props: Record<string, unknown>) => (
                  <CustomAxisTick
                    x={props.x as number}
                    y={props.y as number}
                    payload={props.payload as AxisTickProps["payload"]}
                    categories={categories}
                  />
                )}
              />
              <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
              <Radar
                name="Score"
                dataKey="score"
                stroke="hsl(221, 83%, 53%)"
                fill="hsl(221, 83%, 53%)"
                fillOpacity={0.25}
                dot={{ r: 4, fill: "hsl(221, 83%, 53%)", strokeWidth: 0 }}
                isAnimationActive={animate}
                animationDuration={560}
                animationEasing="ease-out"
              />
            </RadarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
