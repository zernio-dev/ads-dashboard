import { describe, expect, it } from 'vitest';
import { bucketRows, mergeRows, sumRows } from './metrics';
import type { TimelineRow } from './zernio/types';

const row = (overrides: Partial<TimelineRow>): TimelineRow => ({
  date: '2026-07-01',
  spend: 0,
  impressions: 0,
  reach: 0,
  clicks: 0,
  engagement: 0,
  ctr: 0,
  cpc: 0,
  cpm: 0,
  conversions: 0,
  costPerConversion: 0,
  purchaseValue: 0,
  roas: 0,
  ...overrides,
});

describe('sumRows', () => {
  it('sums additive fields', () => {
    const totals = sumRows([
      row({ spend: 10, clicks: 5, impressions: 100, conversions: 2, purchaseValue: 40 }),
      row({ date: '2026-07-02', spend: 20, clicks: 15, impressions: 300, conversions: 3, purchaseValue: 60 }),
    ]);
    expect(totals.spend).toBe(30);
    expect(totals.clicks).toBe(20);
    expect(totals.impressions).toBe(400);
    expect(totals.conversions).toBe(5);
    expect(totals.purchaseValue).toBe(100);
  });

  it('recomputes rates from sums, not averages', () => {
    const totals = sumRows([
      row({ clicks: 10, impressions: 100, ctr: 10 }),
      row({ date: '2026-07-02', clicks: 0, impressions: 900, ctr: 0 }),
    ]);
    expect(totals.ctr).toBe(1); // 10/1000, not avg(10, 0)
  });

  it('derives cpc, cpm, costPerConversion, roas with zero guards', () => {
    const totals = sumRows([
      row({ spend: 100, clicks: 50, impressions: 10000, conversions: 4, purchaseValue: 300 }),
    ]);
    expect(totals.cpc).toBe(2);
    expect(totals.cpm).toBe(10);
    expect(totals.costPerConversion).toBe(25);
    expect(totals.roas).toBe(3);

    const zero = sumRows([row({})]);
    expect(zero.cpc).toBe(0);
    expect(zero.cpm).toBe(0);
    expect(zero.costPerConversion).toBe(0);
    expect(zero.roas).toBe(0);
  });

  it('handles empty input', () => {
    expect(sumRows([]).spend).toBe(0);
  });
});

describe('bucketRows', () => {
  it('day passes rows through sorted by date', () => {
    const out = bucketRows([row({ date: '2026-07-02' }), row({ date: '2026-07-01' })], 'day');
    expect(out.map((r) => r.date)).toEqual(['2026-07-01', '2026-07-02']);
  });

  it('buckets by ISO week (Monday start)', () => {
    const out = bucketRows(
      [
        row({ date: '2026-07-05', spend: 1 }), // Sunday -> week of Mon 2026-06-29
        row({ date: '2026-07-06', spend: 2 }), // Monday -> its own week
      ],
      'week',
    );
    expect(out.map((r) => r.date)).toEqual(['2026-06-29', '2026-07-06']);
  });

  it('buckets by month and recomputes rates', () => {
    const out = bucketRows(
      [
        row({ date: '2026-06-30', clicks: 10, impressions: 100 }),
        row({ date: '2026-07-01', clicks: 5, impressions: 100 }),
        row({ date: '2026-07-15', clicks: 5, impressions: 900 }),
      ],
      'month',
    );
    expect(out.map((r) => r.date)).toEqual(['2026-06-01', '2026-07-01']);
    expect(out[1].clicks).toBe(10);
    expect(out[1].ctr).toBe(1); // 10/1000
  });
});

describe('mergeRows', () => {
  it('merges rows from multiple accounts by date, recomputing rates', () => {
    const merged = mergeRows([
      [row({ date: '2026-07-01', spend: 10, clicks: 10, impressions: 100 })],
      [
        row({ date: '2026-07-01', spend: 5, clicks: 0, impressions: 900 }),
        row({ date: '2026-07-02', spend: 7 }),
      ],
    ]);
    expect(merged.map((r) => r.date)).toEqual(['2026-07-01', '2026-07-02']);
    expect(merged[0].spend).toBe(15);
    expect(merged[0].ctr).toBe(1); // 10/1000
    expect(merged[1].spend).toBe(7);
  });
});
