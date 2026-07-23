'use client';

import { Skeleton } from '@/components/ui/skeleton';
import { METRIC_DEFS, fmtMetric, type MetricDef } from '@/lib/format';
import type { Totals } from '@/lib/metrics';

function deltaPct(current: number, previous: number): number | null {
  if (previous === 0) return null;
  const pct = ((current - previous) / previous) * 100;
  return Number.isFinite(pct) ? pct : null;
}

function Delta({
  current,
  previous,
  lowerIsBetter,
  className = 'text-sm',
}: {
  current: number;
  previous: number;
  lowerIsBetter?: boolean;
  className?: string;
}) {
  const pct = deltaPct(current, previous);
  if (pct === null) return null;
  const isGood = lowerIsBetter ? pct < 0 : pct > 0;
  const tone = pct === 0 ? 'text-charcoal-muted' : isGood ? 'text-emerald-700' : 'text-coral';
  return (
    <span className={`font-mono font-medium tabular-nums ${tone} ${className}`}>
      {pct > 0 ? '+' : ''}
      {pct.toFixed(1)}%
    </span>
  );
}

/**
 * Editorial overview: one hero number (spend) and a compact strip for the
 * rest, instead of a grid of equal cards.
 */
export function HeroStats({
  totals,
  compareTotals,
  currency,
  periodLabel,
  isMixedCurrency = false,
  isLoading,
}: {
  totals: Totals | null;
  compareTotals: Totals | null;
  currency: string;
  periodLabel: string;
  isMixedCurrency?: boolean;
  isLoading: boolean;
}) {
  const spendDef = METRIC_DEFS[0];
  const stripDefs = METRIC_DEFS.slice(1) as MetricDef[];

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="font-mono text-xs font-bold uppercase tracking-wide text-charcoal-muted">
          Spend · {periodLabel}
        </p>
        {isLoading || !totals ? (
          <Skeleton className="h-14 w-56 bg-cream" />
        ) : (
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="amount text-5xl font-semibold tracking-[-0.03em] tabular-nums text-charcoal sm:text-6xl">
              {fmtMetric(totals.spend, spendDef.kind, currency)}
            </span>
            {compareTotals && (
              <Delta current={totals.spend} previous={compareTotals.spend} className="text-base" />
            )}
          </div>
        )}
        {isMixedCurrency && (
          <p className="font-mono text-[11px] text-charcoal-muted">
            Your accounts run in different currencies. This view covers {currency} accounts; use
            the currency toggle to switch.
          </p>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-t border-cream-muted pt-5 sm:grid-cols-4 lg:grid-cols-7">
        {stripDefs.map((def) => (
          <div key={def.key} className="space-y-0.5">
            <dt className="font-mono text-[11px] font-bold uppercase tracking-wide text-charcoal-muted">
              {def.label}
            </dt>
            {isLoading || !totals ? (
              <Skeleton className="h-6 w-16 bg-cream" />
            ) : (
              <dd className="flex items-baseline gap-1.5">
                <span
                  className={`text-lg font-semibold tabular-nums text-charcoal ${
                    def.kind === 'currency' ? 'amount' : ''
                  }`}
                >
                  {fmtMetric(totals[def.key], def.kind, currency)}
                </span>
                {compareTotals && (
                  <Delta
                    current={totals[def.key]}
                    previous={compareTotals[def.key]}
                    lowerIsBetter={def.lowerIsBetter}
                    className="text-xs"
                  />
                )}
              </dd>
            )}
          </div>
        ))}
      </dl>
    </div>
  );
}
