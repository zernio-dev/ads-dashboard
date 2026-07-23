/** Whole units from 100 up (€2,140), two decimals below (€0.87) — avoids
 *  ragged one-decimal outputs like €827.2. */
export function fmtCurrency(n: number, currency = 'USD'): string {
  const digits = Math.abs(n) >= 100 ? 0 : 2;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(n);
}

export function fmtCompact(n: number): string {
  return new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
}

export function fmtNumber(n: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(n));
}

export function fmtPct(n: number): string {
  return `${n.toFixed(2)}%`;
}

export function fmtCurrencyCompact(n: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(n);
}

/** '2026-07-05' -> 'Jul 5' (day/week buckets) or 'Jul' (month bucket). */
export function fmtDateTick(date: string, bucket: 'day' | 'week' | 'month' = 'day'): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    ...(bucket === 'month' ? {} : { day: 'numeric' }),
    timeZone: 'UTC',
  }).format(d);
}

export function fmtDateLong(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return date;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);
}

export type MetricKind = 'currency' | 'count' | 'pct' | 'ratio';

export interface MetricDef {
  key: 'spend' | 'impressions' | 'clicks' | 'conversions' | 'ctr' | 'cpc' | 'cpm' | 'roas';
  label: string;
  kind: MetricKind;
  /** true when a decrease is the good direction (costs) */
  lowerIsBetter?: boolean;
}

export const METRIC_DEFS: MetricDef[] = [
  { key: 'spend', label: 'Spend', kind: 'currency' },
  { key: 'impressions', label: 'Impressions', kind: 'count' },
  { key: 'clicks', label: 'Clicks', kind: 'count' },
  { key: 'conversions', label: 'Conversions', kind: 'count' },
  { key: 'ctr', label: 'CTR', kind: 'pct' },
  { key: 'cpc', label: 'CPC', kind: 'currency', lowerIsBetter: true },
  { key: 'cpm', label: 'CPM', kind: 'currency', lowerIsBetter: true },
  { key: 'roas', label: 'ROAS', kind: 'ratio' },
];

export function fmtMetric(value: number, kind: MetricKind, currency = 'USD'): string {
  if (kind === 'currency') return fmtCurrency(value, currency);
  if (kind === 'pct') return fmtPct(value);
  if (kind === 'ratio') return `${value.toFixed(2)}x`;
  return fmtCompact(value);
}
