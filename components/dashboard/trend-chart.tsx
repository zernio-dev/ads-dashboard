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

const CORAL = '#eb3514';
const CORAL_MUTED = '#e09282';
const GRID = '#edece8';
const INK_MUTED = '#6b6b6b';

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
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs font-bold uppercase tracking-wide text-charcoal-muted">
          Trend
        </span>
        <Select value={metricKey} onValueChange={(v) => setMetricKey(v as MetricDef['key'])}>
          <SelectTrigger className="w-36 rounded-xl border-cream-muted bg-white font-mono text-xs" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {METRIC_DEFS.map((d) => (
              <SelectItem key={d.key} value={d.key} className="font-mono text-xs">
                {d.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading || !rows ? (
        <Skeleton className="h-72 w-full bg-cream" />
      ) : points.length === 0 ? (
        <div className="flex h-72 items-center justify-center text-sm text-charcoal-muted">
          No ad activity in this period.
        </div>
      ) : (
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CORAL} stopOpacity={0.16} />
                  <stop offset="100%" stopColor={CORAL} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={GRID} vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 11, fill: INK_MUTED, fontFamily: 'Menlo, monospace' }}
                tickLine={false}
                axisLine={false}
                minTickGap={32}
              />
              <YAxis
                width={48}
                tick={{ fontSize: 11, fill: INK_MUTED, fontFamily: 'Menlo, monospace' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => fmtCompact(v)}
              />
              <Tooltip
                cursor={{ stroke: CORAL_MUTED, strokeWidth: 1 }}
                formatter={(value, name, item) => {
                  const label =
                    name === 'compareValue'
                      ? `Previous (${(item.payload as ChartPoint).compareDate ?? ''})`
                      : def.label;
                  return [fmtMetric(Number(value), def.kind, currency), label];
                }}
                contentStyle={{
                  borderRadius: 12,
                  border: '1px solid #d9d8d3',
                  background: '#ffffff',
                  color: '#2d2d2d',
                  fontSize: 12,
                  fontFamily: 'Menlo, monospace',
                  boxShadow: '0 4px 16px rgba(45,45,45,0.06)',
                }}
              />
              {compareRows && (
                <Legend
                  formatter={(name: string) =>
                    name === 'compareValue' ? 'Previous period' : 'Current period'
                  }
                  wrapperStyle={{ fontSize: 11, fontFamily: 'Menlo, monospace' }}
                />
              )}
              {compareRows && (
                <Area
                  type="monotone"
                  dataKey="compareValue"
                  stroke={CORAL_MUTED}
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  fill="none"
                  dot={false}
                />
              )}
              <Area
                type="monotone"
                dataKey="value"
                stroke={CORAL}
                strokeWidth={2}
                fill="url(#trendFill)"
                dot={false}
                activeDot={{ r: 4, fill: CORAL, stroke: '#ffffff', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
