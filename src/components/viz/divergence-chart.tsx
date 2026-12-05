"use client";

import type { z } from "zod";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";
import type { EvaluationResponseSchema } from "@/lib/api/contracts";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { formatPct } from "@/lib/format";

// The evaluation divergence chart (SPEC-UIUX §6): one chart only, the
// target's divergence against the peer median — never dashboard furniture.
// Series colors resolve to the ink-ramp `--chart-*` tokens; no raw color
// value appears anywhere in the series palette.

type PathPoint = z.infer<
  (typeof EvaluationResponseSchema)["shape"]["pathPoints"]
>[number];

type ChartRow = {
  bucketMs: number;
  target: number;
  peer: number;
};

const config = {
  target: { label: "Target divergence", color: "var(--chart-1)" },
  peer: { label: "Peer median", color: "var(--chart-2)" },
} satisfies ChartConfig;

/**
 * The per-bucket divergence series. `targetIssuerId` selects the target's
 * points when the series carries the whole cohort; the peer median is the
 * cohort-wide value every point already carries, so it is identical across
 * issuers within a bucket.
 */
export function buildChartRows(
  points: readonly PathPoint[],
  targetIssuerId?: string,
): ChartRow[] {
  // Fail closed: the chart is labeled "Target divergence", so an
  // unselected series spanning several issuers would plot a fabricated
  // splice — when no target is given and the points carry more than one
  // issuer, render nothing rather than a mislabeled series. (The
  // EvaluationResponse contract does not yet expose the target issuer
  // id; the mounting page cannot pass one until it does.)
  if (
    targetIssuerId === undefined &&
    new Set(points.map((p) => p.issuerId)).size > 1
  ) {
    return [];
  }
  const byBucket = new Map<number, PathPoint>();
  for (const point of points) {
    if (targetIssuerId !== undefined && point.issuerId !== targetIssuerId) {
      continue;
    }
    byBucket.set(point.bucketMs, point);
  }
  return [...byBucket.entries()]
    .sort(([a], [b]) => a - b)
    .map(([bucketMs, point]) => ({
      bucketMs,
      target: point.divergence,
      peer: point.peerMedianReturn,
    }));
}

export function DivergenceChart({
  points,
  targetIssuerId,
  className,
}: {
  points: readonly PathPoint[];
  targetIssuerId?: string;
  className?: string;
}) {
  const rows = buildChartRows(points, targetIssuerId);
  if (rows.length === 0) return null;

  return (
    <ChartContainer config={config} className={className ?? "h-56 w-full"}>
      <AreaChart data={rows} margin={{ left: 8, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="fill-target" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--chart-1)" stopOpacity={0.8} />
            <stop offset="95%" stopColor="var(--chart-1)" stopOpacity={0.1} />
          </linearGradient>
          <linearGradient id="fill-peer" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--chart-2)" stopOpacity={0.8} />
            <stop offset="95%" stopColor="var(--chart-2)" stopOpacity={0.1} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis
          dataKey="bucketMs"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={32}
          tickFormatter={(bucketMs: number) =>
            new Date(bucketMs).toISOString().slice(11, 16)
          }
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickFormatter={(value: number) => formatPct(value)}
          width={56}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value, name) => (
                <span className="tabular-nums">
                  {name}: {formatPct(Number(value))}
                </span>
              )}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Area
          dataKey="peer"
          type="monotone"
          fill="url(#fill-peer)"
          stroke="var(--chart-2)"
          isAnimationActive={false}
        />
        <Area
          dataKey="target"
          type="monotone"
          fill="url(#fill-target)"
          stroke="var(--chart-1)"
          isAnimationActive={false}
        />
      </AreaChart>
    </ChartContainer>
  );
}
