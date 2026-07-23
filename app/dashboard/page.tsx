'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { ALL_ACCOUNTS, AccountPicker } from '@/components/dashboard/account-picker';
import { AccountsPanel } from '@/components/dashboard/accounts-panel';
import { AdDetailSheet } from '@/components/dashboard/ad-detail-sheet';
import { BackfillBanner } from '@/components/dashboard/backfill-banner';
import { CampaignDrillSheet } from '@/components/dashboard/campaign-drill-sheet';
import { CampaignsTable, type TreeSort } from '@/components/dashboard/campaigns-table';
import { DashboardHeader } from '@/components/dashboard/header';
import { DateRangePicker } from '@/components/dashboard/date-range-picker';
import { HeroStats } from '@/components/dashboard/hero-stats';
import { TrendChart, type TrendSeries } from '@/components/dashboard/trend-chart';
import { UpsellGate } from '@/components/dashboard/upsell-gate';
import { RANGE_PRESETS, presetWindow, prevWindow, type DateWindow } from '@/lib/date-range';
import { mergeRows, sumRows, type Bucket } from '@/lib/metrics';
import { useZernioQueries, useZernioQuery } from '@/lib/zernio/use-zernio-query';
import {
  ADS_PLATFORMS,
  PLATFORM_SERIES,
  type AccountsResponse,
  type TimelineResponse,
  type TimelineRow,
  type TreeCampaign,
  type TreeResponse,
} from '@/lib/zernio/types';

/* Section inside the report sheet: flush-stacked, top border as divider
   (same pattern as the landing's SheetPanel rails). */
function SheetSection({
  first = false,
  children,
}: {
  first?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className={`px-6 py-8 sm:px-10 ${first ? '' : 'border-t border-cream-muted'}`}>
      {children}
    </section>
  );
}

function timelineRequests({
  accountIds,
  window,
}: {
  accountIds: string[];
  window: DateWindow;
}) {
  if (accountIds.length === 0) return null;
  return accountIds.map((id) => ({
    path: 'v1/ads/timeline',
    params: { accountId: id, fromDate: window.from, toDate: window.to },
  }));
}

export default function DashboardPage() {
  const [selection, setSelection] = useState<string>(ALL_ACCOUNTS);
  const [preset, setPreset] = useState('30');
  const [bucket, setBucket] = useState<Bucket>('day');
  const [compareOn, setCompareOn] = useState(false);
  const [sort, setSort] = useState<TreeSort>('spend_desc');
  const [page, setPage] = useState(1);
  const [drillCampaign, setDrillCampaign] = useState<TreeCampaign | null>(null);
  const [detailAdId, setDetailAdId] = useState<string | null>(null);

  const accountsQuery = useZernioQuery<AccountsResponse>('v1/accounts');
  const adsAccounts = useMemo(
    () =>
      (accountsQuery.data?.accounts ?? []).filter((a) =>
        (ADS_PLATFORMS as readonly string[]).includes(a.platform),
      ),
    [accountsQuery.data],
  );

  const selectedIds = useMemo(
    () => (selection === ALL_ACCOUNTS ? adsAccounts.map((a) => a._id) : [selection]),
    [selection, adsAccounts],
  );

  const range = useMemo(() => presetWindow(preset), [preset]);
  const compareRange = useMemo(() => prevWindow(range), [range]);
  const periodLabel =
    RANGE_PRESETS.find((p) => p.value === preset)?.label.toLowerCase() ?? `last ${preset} days`;

  const timelineQuery = useZernioQueries<TimelineResponse>(
    timelineRequests({ accountIds: selectedIds, window: range }),
  );
  const compareQuery = useZernioQueries<TimelineResponse>(
    compareOn ? timelineRequests({ accountIds: selectedIds, window: compareRange }) : null,
  );
  // The tree endpoint aggregates across all accessible accounts when
  // accountId is omitted, so the unified view is a single call.
  const treeQuery = useZernioQuery<TreeResponse>(
    selectedIds.length > 0 ? 'v1/ads/tree' : null,
    {
      accountId: selection === ALL_ACCOUNTS ? undefined : selection,
      fromDate: range.from,
      toDate: range.to,
      page,
      limit: 20,
      sort,
    },
  );

  const timelineRows = useMemo(
    () => (timelineQuery.data ? mergeRows(timelineQuery.data.map((d) => d.rows ?? [])) : null),
    [timelineQuery.data],
  );
  const compareRows = useMemo(
    () => (compareQuery.data ? mergeRows(compareQuery.data.map((d) => d.rows ?? [])) : null),
    [compareQuery.data],
  );

  // Chart series: one line per platform in the unified view (mirrors the
  // internal ads dashboard), a single coral series otherwise.
  const chartSeries = useMemo<TrendSeries[] | null>(() => {
    if (!timelineQuery.data || !timelineRows) return null;
    if (selection !== ALL_ACCOUNTS) {
      return [{ key: 'value', label: 'Current period', color: '#eb3514', rows: timelineRows }];
    }
    const byPlatform = new Map<string, TimelineRow[][]>();
    selectedIds.forEach((id, i) => {
      const platform = adsAccounts.find((a) => a._id === id)?.platform;
      const rows = timelineQuery.data?.[i]?.rows;
      if (!platform || !rows) return;
      byPlatform.set(platform, [...(byPlatform.get(platform) ?? []), rows]);
    });
    const series = [...byPlatform.entries()].map(([platform, rowSets]) => ({
      key: platform,
      label: PLATFORM_SERIES[platform]?.label ?? platform,
      color: PLATFORM_SERIES[platform]?.color ?? '#eb3514',
      rows: mergeRows(rowSets),
    }));
    if (series.length <= 1) {
      return [{ key: 'value', label: 'Current period', color: '#eb3514', rows: timelineRows }];
    }
    return series;
  }, [timelineQuery.data, timelineRows, selection, selectedIds, adsAccounts]);

  // No FX normalization: totals are summed in each account's native currency.
  // Label with the dominant-by-spend currency and flag when they're mixed.
  const currencyInfo = useMemo(() => {
    const bySpend = new Map<string, number>();
    for (const c of treeQuery.data?.campaigns ?? []) {
      if (!c.currency || !(c.metrics?.spend ?? 0)) continue;
      bySpend.set(c.currency, (bySpend.get(c.currency) ?? 0) + (c.metrics?.spend ?? 0));
    }
    const sorted = [...bySpend.entries()].sort((a, b) => b[1] - a[1]);
    return {
      currency: sorted[0]?.[0] ?? treeQuery.data?.campaigns?.[0]?.currency ?? 'USD',
      isMixed: sorted.length > 1,
    };
  }, [treeQuery.data]);

  const rateLimited = [accountsQuery, timelineQuery, compareQuery, treeQuery].find(
    (q) => q.error?.status === 429,
  );
  useEffect(() => {
    if (rateLimited) {
      toast.warning('Rate limited by the API. Give it a moment and retry.');
    }
  }, [rateLimited]);

  const totals = timelineRows ? sumRows(timelineRows) : null;
  const compareTotals = compareOn && compareRows ? sumRows(compareRows) : null;
  const { currency, isMixed: isMixedCurrency } = currencyInfo;
  const isBackfilling = timelineQuery.isBackfilling || treeQuery.isBackfilling;
  const adsAccessDenied = [timelineQuery, treeQuery].some((q) => q.error?.status === 403);

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-cream">
      <DashboardHeader>
        <AccountPicker
          accounts={adsAccounts}
          value={selection}
          onChange={(id) => {
            setSelection(id);
            setPage(1);
          }}
        />
      </DashboardHeader>

      <main className="mx-auto w-full max-w-[1080px] flex-1 px-6 pb-16 lg:px-8">
        <div className="rounded-[24px] border border-cream-muted bg-white">
          {adsAccessDenied ? (
            <UpsellGate />
          ) : !accountsQuery.isLoading && adsAccounts.length === 0 ? (
            <div className="flex flex-col items-center gap-3 px-6 py-24 text-center">
              <span className="font-mono text-sm font-bold text-coral">NO AD ACCOUNTS</span>
              <p className="max-w-md text-base font-medium leading-6 text-charcoal-muted">
                Connect an ad platform in your{' '}
                <a
                  href="https://zernio.com/dashboard"
                  className="text-charcoal underline underline-offset-4"
                  target="_blank"
                  rel="noreferrer"
                >
                  Zernio dashboard
                </a>{' '}
                and come back.
              </p>
            </div>
          ) : (
            <>
              <SheetSection first>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-8">
                  <span className="font-mono text-sm font-bold text-coral">PERFORMANCE</span>
                  <DateRangePicker
                    preset={preset}
                    onPresetChange={(v) => {
                      setPreset(v);
                      setPage(1);
                    }}
                    bucket={bucket}
                    onBucketChange={setBucket}
                    compareOn={compareOn}
                    onCompareChange={setCompareOn}
                  />
                </div>
                {timelineQuery.error ? (
                  <ErrorNote message={timelineQuery.error.message} onRetry={timelineQuery.refetch} />
                ) : (
                  <HeroStats
                    totals={totals}
                    compareTotals={compareTotals}
                    currency={currency}
                    periodLabel={periodLabel}
                    isMixedCurrency={isMixedCurrency}
                    isLoading={timelineQuery.isLoading}
                  />
                )}
              </SheetSection>

              {isBackfilling && <BackfillBanner />}

              {!timelineQuery.error && (
                <SheetSection>
                  <TrendChart
                    series={chartSeries}
                    compareRows={compareOn ? compareRows : null}
                    bucket={bucket}
                    currency={currency}
                    isLoading={timelineQuery.isLoading}
                  />
                </SheetSection>
              )}

              <SheetSection>
                {treeQuery.error ? (
                  <ErrorNote message={treeQuery.error.message} onRetry={treeQuery.refetch} />
                ) : (
                  <CampaignsTable
                    campaigns={treeQuery.data?.campaigns ?? null}
                    pagination={treeQuery.data?.pagination}
                    sort={sort}
                    onSortChange={(s) => {
                      setSort(s);
                      setPage(1);
                    }}
                    page={page}
                    onPageChange={setPage}
                    onCampaignClick={setDrillCampaign}
                    isLoading={treeQuery.isLoading}
                  />
                )}
              </SheetSection>

              <SheetSection>
                <AccountsPanel accounts={adsAccounts} />
              </SheetSection>
            </>
          )}
        </div>

        <p className="pt-6 text-center font-mono text-xs text-charcoal-muted">
          Open source ·{' '}
          <a
            href="https://github.com/zernio-dev/ads-dashboard"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-charcoal"
          >
            GitHub
          </a>{' '}
          · Built on the{' '}
          <a
            href="https://zernio.com/docs"
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 hover:text-charcoal"
          >
            Zernio Ads API
          </a>
        </p>
      </main>

      <CampaignDrillSheet
        campaign={drillCampaign}
        onClose={() => setDrillCampaign(null)}
        onAdClick={(ad) => setDetailAdId(ad._id)}
      />
      <AdDetailSheet adId={detailAdId} currency={currency} onClose={() => setDetailAdId(null)} />
    </div>
  );
}

function ErrorNote({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-xl border border-coral-muted bg-coral/5 px-4 py-6 text-center">
      <p className="text-sm font-medium text-coral">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 font-mono text-xs text-charcoal underline underline-offset-4"
      >
        Retry
      </button>
    </div>
  );
}
