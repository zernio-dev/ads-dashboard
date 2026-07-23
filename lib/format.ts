export function fmtCurrency(n: number, currency = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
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
