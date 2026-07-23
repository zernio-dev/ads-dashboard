'use client';

import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { METRIC_DEFS, fmtMetric } from '@/lib/format';
import type { Totals } from '@/lib/metrics';

function DeltaChip({
  current,
  previous,
  lowerIsBetter,
}: {
  current: number;
  previous: number;
  lowerIsBetter?: boolean;
}) {
  if (previous === 0) return null;
  const pct = ((current - previous) / previous) * 100;
  if (!Number.isFinite(pct)) return null;
  const isGood = lowerIsBetter ? pct < 0 : pct > 0;
  const tone =
    pct === 0
      ? 'text-neutral-500 dark:text-neutral-400'
      : isGood
        ? 'text-green-700 dark:text-green-400'
        : 'text-red-700 dark:text-red-400';
  return (
    <span className={`text-xs font-medium ${tone}`}>
      {pct > 0 ? '+' : ''}
      {pct.toFixed(1)}%
    </span>
  );
}

export function OverviewCards({
  totals,
  compareTotals,
  currency,
  isLoading,
}: {
  totals: Totals | null;
  compareTotals: Totals | null;
  currency: string;
  isLoading: boolean;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {METRIC_DEFS.map((def) => (
        <Card key={def.key}>
          <CardContent className="space-y-1 py-4">
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              {def.label}
            </p>
            {isLoading || !totals ? (
              <Skeleton className="h-7 w-20" />
            ) : (
              <div className="flex items-baseline gap-2">
                <p className="text-xl font-semibold tabular-nums text-neutral-900 dark:text-white">
                  {fmtMetric(totals[def.key], def.kind, currency)}
                </p>
                {compareTotals && (
                  <DeltaChip
                    current={totals[def.key]}
                    previous={compareTotals[def.key]}
                    lowerIsBetter={def.lowerIsBetter}
                  />
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
