'use client';

import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { METRIC_DEFS, fmtCompact, fmtMetric, type MetricDef } from '@/lib/format';
import { bucketRows, type Bucket } from '@/lib/metrics';
import type { TimelineRow } from '@/lib/zernio/types';

const SERIES_COLOR = 'var(--viz-series-1)';

interface ChartPoint {
  date: string;
  value: number;
  compareValue?: number;
  compareDate?: string;
}

function buildPoints({
  rows,
  compareRows,
  bucket,
  metricKey,
}: {
  rows: TimelineRow[];
  compareRows: TimelineRow[] | null;
  bucket: Bucket;
  metricKey: MetricDef['key'];
}): ChartPoint[] {
  const current = bucketRows(rows, bucket);
  const compare = compareRows ? bucketRows(compareRows, bucket) : null;
  return current.map((row, i) => ({
    date: row.date,
    value: row[metricKey] ?? 0,
    compareValue: compare?.[i]?.[metricKey] ?? undefined,
    compareDate: compare?.[i]?.date,
  }));
}

export function TrendChart({
  rows,
  compareRows,
  bucket,
  currency,
  isLoading,
}: {
  rows: TimelineRow[] | null;
  compareRows: TimelineRow[] | null;
  bucket: Bucket;
  currency: string;
  isLoading: boolean;
}) {
  const [metricKey, setMetricKey] = useState<MetricDef['key']>('spend');
  const def = METRIC_DEFS.find((d) => d.key === metricKey) ?? METRIC_DEFS[0];

  const points = useMemo(
    () => (rows ? buildPoints({ rows, compareRows, bucket, metricKey }) : []),
    [rows, compareRows, bucket, metricKey],
  );

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between space-y-0">
        <CardTitle className="text-base">Trend</CardTitle>
        <Select value={metricKey} onValueChange={(v) => setMetricKey(v as MetricDef['key'])}>
          <SelectTrigger className="w-36" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {METRIC_DEFS.map((d) => (
              <SelectItem key={d.key} value={d.key}>
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </CardHeader>
      <CardContent>
        {isLoading || !rows ? (
          <Skeleton className="h-72 w-full" />
        ) : points.length === 0 ? (
          <div className="flex h-72 items-center justify-center text-sm text-neutral-500 dark:text-neutral-400">
            No ad activity in this period.
          </div>
        ) : (
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={SERIES_COLOR} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={SERIES_COLOR} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke="var(--viz-grid)" strokeDasharray="0" vertical={false} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: 'currentColor' }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={32}
                  className="text-neutral-500 dark:text-neutral-400"
                />
                <YAxis
                  width={48}
                  tick={{ fontSize: 12, fill: 'currentColor' }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v: number) => fmtCompact(v)}
                  className="text-neutral-500 dark:text-neutral-400"
                />
                <Tooltip
                  cursor={{ stroke: 'var(--viz-grid)', strokeWidth: 1 }}
                  formatter={(value, name, item) => {
                    const label =
                      name === 'compareValue'
                        ? `Previous (${(item.payload as ChartPoint).compareDate ?? ''})`
                        : def.label;
                    return [fmtMetric(Number(value), def.kind, currency), label];
                  }}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid var(--viz-grid)',
                    background: 'var(--card)',
                    color: 'var(--card-foreground)',
                    fontSize: 12,
                  }}
                />
                {compareRows && (
                  <Legend
                    formatter={(name: string) =>
                      name === 'compareValue' ? 'Previous period' : 'Current period'
                    }
                    wrapperStyle={{ fontSize: 12 }}
                  />
                )}
                {compareRows && (
                  <Area
                    type="monotone"
                    dataKey="compareValue"
                    stroke={SERIES_COLOR}
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    strokeOpacity={0.55}
                    fill="none"
                    dot={false}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={SERIES_COLOR}
                  strokeWidth={2}
                  fill="url(#trendFill)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
