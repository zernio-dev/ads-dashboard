'use client';

import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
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
import { useHideAmounts } from '@/components/dashboard/hide-amounts';
import {
  METRIC_DEFS,
  fmtCompact,
  fmtCurrencyCompact,
  fmtDateLong,
  fmtDateTick,
  fmtMetric,
  type MetricDef,
} from '@/lib/format';
import { bucketRows, type Bucket } from '@/lib/metrics';
import type { TimelineRow } from '@/lib/zernio/types';

const CORAL = '#eb3514';
const CORAL_MUTED = '#e09282';
const GRID = '#edece8';
const INK_MUTED = '#6b6b6b';

export interface TrendSeries {
  key: string;
  label: string;
  color: string;
  rows: TimelineRow[];
}

const AXIS_TICK = { fontSize: 11, fill: INK_MUTED, fontFamily: 'Menlo, monospace' };
const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: '1px solid #d9d8d3',
  background: '#ffffff',
  color: '#2d2d2d',
  fontSize: 12,
  fontFamily: 'Menlo, monospace',
  boxShadow: '0 4px 16px rgba(45,45,45,0.06)',
};

function singlePoints({
  rows,
  compareRows,
  bucket,
  metricKey,
}: {
  rows: TimelineRow[];
  compareRows: TimelineRow[] | null;
  bucket: Bucket;
  metricKey: MetricDef['key'];
}) {
  const current = bucketRows(rows, bucket);
  const compare = compareRows ? bucketRows(compareRows, bucket) : null;
  return current.map((row, i) => ({
    date: row.date,
    value: row[metricKey] ?? 0,
    compareValue: compare?.[i]?.[metricKey] ?? undefined,
    compareDate: compare?.[i]?.date,
  }));
}

function multiPoints({
  series,
  bucket,
  metricKey,
}: {
  series: TrendSeries[];
  bucket: Bucket;
  metricKey: MetricDef['key'];
}) {
  const byDate = new Map<string, Record<string, number | string>>();
  for (const s of series) {
    for (const row of bucketRows(s.rows, bucket)) {
      const point = byDate.get(row.date) ?? { date: row.date };
      point[s.key] = row[metricKey] ?? 0;
      byDate.set(row.date, point);
    }
  }
  return [...byDate.values()].sort((a, b) =>
    String(a.date).localeCompare(String(b.date)),
  );
}

export function TrendChart({
  series,
  compareRows,
  bucket,
  currency,
  isLoading,
}: {
  /** One entry renders the coral area (with optional compare); several render
   *  one line per platform, like the internal ads dashboard. */
  series: TrendSeries[] | null;
  compareRows: TimelineRow[] | null;
  bucket: Bucket;
  currency: string;
  isLoading: boolean;
}) {
  const [metricKey, setMetricKey] = useState<MetricDef['key']>('spend');
  const def = METRIC_DEFS.find((d) => d.key === metricKey) ?? METRIC_DEFS[0];
  const isMulti = (series?.length ?? 0) > 1;
  const amountsHidden = useHideAmounts();
  const isMoneyChart = def.kind === 'currency' && amountsHidden;

  const multiData = useMemo(
    () => (series && isMulti ? multiPoints({ series, bucket, metricKey }) : []),
    [series, bucket, metricKey, isMulti],
  );
  const singleData = useMemo(
    () =>
      series && !isMulti && series.length > 0
        ? singlePoints({ rows: series[0].rows, compareRows, bucket, metricKey })
        : [],
    [series, compareRows, bucket, metricKey, isMulti],
  );
  const points = isMulti ? multiData : singleData;

  const labelFor = (name: string) => {
    if (name === 'compareValue') return 'Previous period';
    if (name === 'value') return 'Current period';
    return series?.find((s) => s.key === name)?.label ?? name;
  };

  const tickFor = (v: string) => fmtDateTick(v, bucket);
  const yTickFor = (v: number) =>
    def.kind === 'currency' ? fmtCurrencyCompact(v, currency) : fmtCompact(v);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs font-bold uppercase tracking-wide text-charcoal-muted">
          Trend{isMulti ? ' by platform' : ''}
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

      {isLoading || !series ? (
        <Skeleton className="h-72 w-full bg-cream" />
      ) : points.length === 0 ? (
        <div className="flex h-72 items-center justify-center text-sm text-charcoal-muted">
          No ad activity in this period.
        </div>
      ) : (
        <div className={`h-72 w-full ${isMoneyChart ? 'money-chart' : ''}`}>
          <ResponsiveContainer width="100%" height="100%">
            {isMulti ? (
              <LineChart data={multiData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={32} tickFormatter={tickFor} />
                <YAxis width={56} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={yTickFor} />
                <Tooltip
                  cursor={{ stroke: CORAL_MUTED, strokeWidth: 1 }}
                  formatter={(value, name) => [
                    fmtMetric(Number(value), def.kind, currency),
                    labelFor(String(name)),
                  ]}
                  labelFormatter={(l) => fmtDateLong(String(l))}
                  contentStyle={TOOLTIP_STYLE}
                />
                <Legend
                  formatter={labelFor}
                  wrapperStyle={{ fontSize: 11, fontFamily: 'Menlo, monospace' }}
                />
                {series.map((s) => (
                  <Line
                    key={s.key}
                    type="monotone"
                    dataKey={s.key}
                    stroke={s.color}
                    strokeWidth={2}
                    dot={false}
                    activeDot={{ r: 4, fill: s.color, stroke: '#ffffff', strokeWidth: 2 }}
                    connectNulls
                  />
                ))}
              </LineChart>
            ) : (
              <AreaChart data={singleData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={CORAL} stopOpacity={0.16} />
                    <stop offset="100%" stopColor={CORAL} stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="date" tick={AXIS_TICK} tickLine={false} axisLine={false} minTickGap={32} tickFormatter={tickFor} />
                <YAxis width={56} tick={AXIS_TICK} tickLine={false} axisLine={false} tickFormatter={yTickFor} />
                <Tooltip
                  cursor={{ stroke: CORAL_MUTED, strokeWidth: 1 }}
                  formatter={(value, name, item) => {
                    const compareDate = (item.payload as { compareDate?: string }).compareDate;
                    const label =
                      name === 'compareValue'
                        ? `Previous (${compareDate ? fmtDateLong(compareDate) : ''})`
                        : def.label;
                    return [fmtMetric(Number(value), def.kind, currency), label];
                  }}
                  labelFormatter={(l) => fmtDateLong(String(l))}
                  contentStyle={TOOLTIP_STYLE}
                />
                {compareRows && (
                  <Legend formatter={labelFor} wrapperStyle={{ fontSize: 11, fontFamily: 'Menlo, monospace' }} />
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
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
