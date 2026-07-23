import type { TimelineRow } from './zernio/types';

export type Bucket = 'day' | 'week' | 'month';

export interface Totals {
  spend: number;
  impressions: number;
  reach: number;
  clicks: number;
  engagement: number;
  conversions: number;
  purchaseValue: number;
  ctr: number;
  cpc: number;
  cpm: number;
  costPerConversion: number;
  roas: number;
}

const ADDITIVE_KEYS = [
  'spend',
  'impressions',
  'reach',
  'clicks',
  'engagement',
  'conversions',
  'purchaseValue',
] as const;

const ratio = (num: number, den: number) => (den > 0 ? num / den : 0);

// Rates are always recomputed from the summed numerators/denominators;
// averaging per-row rates over-weights low-volume days.
function withRates(sums: Record<(typeof ADDITIVE_KEYS)[number], number>): Totals {
  return {
    ...sums,
    ctr: ratio(sums.clicks, sums.impressions) * 100,
    cpc: ratio(sums.spend, sums.clicks),
    cpm: ratio(sums.spend, sums.impressions) * 1000,
    costPerConversion: ratio(sums.spend, sums.conversions),
    roas: ratio(sums.purchaseValue, sums.spend),
  };
}

function sumInto(rows: TimelineRow[]): Totals {
  const sums = Object.fromEntries(ADDITIVE_KEYS.map((k) => [k, 0])) as Record<
    (typeof ADDITIVE_KEYS)[number],
    number
  >;
  for (const r of rows) {
    for (const k of ADDITIVE_KEYS) sums[k] += r[k] ?? 0;
  }
  return withRates(sums);
}

export function sumRows(rows: TimelineRow[]): Totals {
  return sumInto(rows);
}

function bucketStart(date: string, bucket: Bucket): string {
  if (bucket === 'day') return date;
  const d = new Date(`${date}T00:00:00Z`);
  if (bucket === 'month') {
    return `${date.slice(0, 7)}-01`;
  }
  const dow = d.getUTCDay(); // 0 = Sunday
  const daysSinceMonday = (dow + 6) % 7;
  d.setUTCDate(d.getUTCDate() - daysSinceMonday);
  return d.toISOString().slice(0, 10);
}

/** Merge per-account timelines into one series: same-date rows are summed
 *  and rates recomputed, for the unified all-accounts view. */
export function mergeRows(rowSets: TimelineRow[][]): TimelineRow[] {
  const groups = new Map<string, TimelineRow[]>();
  for (const r of rowSets.flat()) {
    const group = groups.get(r.date);
    if (group) group.push(r);
    else groups.set(r.date, [r]);
  }
  return [...groups.entries()]
    .map(([date, group]) => ({ date, ...sumInto(group) }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function bucketRows(rows: TimelineRow[], bucket: Bucket): TimelineRow[] {
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  if (bucket === 'day') return sorted;

  const groups = new Map<string, TimelineRow[]>();
  for (const r of sorted) {
    const start = bucketStart(r.date, bucket);
    const group = groups.get(start);
    if (group) group.push(r);
    else groups.set(start, [r]);
  }
  return [...groups.entries()].map(([date, group]) => ({ date, ...sumInto(group) }));
}
