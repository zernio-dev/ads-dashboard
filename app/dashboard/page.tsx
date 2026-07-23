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
  POSTING_ADS_FAMILY,
  type AccountsResponse,
  type TimelineResponse,
  type TimelineRow,
  type TreeAd,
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
  const [detailAd, setDetailAd] = useState<TreeAd | null>(null);

  const [currencyPick, setCurrencyPick] = useState<string | null>(null);

  // includeOverLimit so the orphan filter below never drops campaigns of a
  // real (merely over-plan-limit) account.
  const accountsQuery = useZernioQuery<AccountsResponse>('v1/accounts', {
    includeOverLimit: 'true',
  });

  const range = useMemo(() => presetWindow(preset), [preset]);
  const compareRange = useMemo(() => prevWindow(range), [range]);
  const periodLabel =
    RANGE_PRESETS.find((p) => p.value === preset)?.label.toLowerCase() ?? `last ${preset} days`;

  // The tree endpoint aggregates across all accessible accounts when
  // accountId is omitted. Beyond feeding the campaigns table, the unified
  // response drives account discovery (which accounts actually carry ads)
  // and per-account currency detection.
  const treeQuery = useZernioQuery<TreeResponse>(
    accountsQuery.data ? 'v1/ads/tree' : null,
    {
      accountId: selection === ALL_ACCOUNTS ? undefined : selection,
      fromDate: range.from,
      toDate: range.to,
      page,
      limit: 20,
      sort,
    },
  );

  // Ads-bearing accounts: every ads-platform account, plus posting accounts
  // that appear in the campaign tree WITHOUT an ads sibling of the same
  // family connected (else the API's sibling expansion would double-count).
  const adsAccounts = useMemo(() => {
    const all = accountsQuery.data?.accounts ?? [];
    const adsPlatformAccounts = all.filter((a) =>
      (ADS_PLATFORMS as readonly string[]).includes(a.platform),
    );
    const presentFamilies = new Set(adsPlatformAccounts.map((a) => a.platform));
    const treeAccountIds = new Set(
      (treeQuery.data?.campaigns ?? []).map((c) => c.accountId).filter(Boolean),
    );
    const postingWithAds = all.filter((a) => {
      const family = POSTING_ADS_FAMILY[a.platform];
      return family && !presentFamilies.has(family) && treeAccountIds.has(a._id);
    });
    return [...adsPlatformAccounts, ...postingWithAds];
  }, [accountsQuery.data, treeQuery.data]);

  const selectedIds = useMemo(
    () => (selection === ALL_ACCOUNTS ? adsAccounts.map((a) => a._id) : [selection]),
    [selection, adsAccounts],
  );

  const timelineQuery = useZernioQueries<TimelineResponse>(
    timelineRequests({ accountIds: selectedIds, window: range }),
  );
  const compareQuery = useZernioQueries<TimelineResponse>(
    compareOn ? timelineRequests({ accountIds: selectedIds, window: compareRange }) : null,
  );

  // No FX conversion: when accounts run in different currencies the view is
  // scoped to one currency at a time (a chip toggle appears), never a
  // nominal cross-currency sum. Accounts whose currency is unknown (no
  // campaigns on this tree page) ride with the dominant group.
  const currencyScope = useMemo(() => {
    const currencyByAccount = new Map<string, string>();
    const spendByCurrency = new Map<string, number>();
    for (const c of treeQuery.data?.campaigns ?? []) {
      if (!c.accountId || !c.currency) continue;
      if (!currencyByAccount.has(c.accountId)) currencyByAccount.set(c.accountId, c.currency);
      spendByCurrency.set(
        c.currency,
        (spendByCurrency.get(c.currency) ?? 0) + (c.metrics?.spend ?? 0),
      );
    }
    const currencies = [...spendByCurrency.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([currency]) => currency);
    const dominant = currencies[0] ?? 'USD';
    const active = currencyPick && currencies.includes(currencyPick) ? currencyPick : dominant;
    const scopedIds = selectedIds.filter((id) => {
      const accountCurrency = currencyByAccount.get(id);
      return accountCurrency ? accountCurrency === active : active === dominant;
    });
    return { currencies, currency: active, scopedIds };
  }, [treeQuery.data, currencyPick, selectedIds]);
  const { currency, currencies } = currencyScope;
  const isMixedCurrency = currencies.length > 1;

  const scopedRowSets = useMemo(() => {
    if (!timelineQuery.data) return null;
    const scoped = new Set(currencyScope.scopedIds);
    return selectedIds
      .map((id, i) => (scoped.has(id) ? (timelineQuery.data?.[i]?.rows ?? []) : null))
      .filter((rows): rows is TimelineRow[] => rows !== null);
  }, [timelineQuery.data, selectedIds, currencyScope.scopedIds]);

  const timelineRows = useMemo(
    () => (scopedRowSets ? mergeRows(scopedRowSets) : null),
    [scopedRowSets],
  );
  const compareRows = useMemo(() => {
    if (!compareQuery.data) return null;
    const scoped = new Set(currencyScope.scopedIds);
    return mergeRows(
      selectedIds
        .map((id, i) => (scoped.has(id) ? (compareQuery.data?.[i]?.rows ?? []) : null))
        .filter((rows): rows is TimelineRow[] => rows !== null),
    );
  }, [compareQuery.data, selectedIds, currencyScope.scopedIds]);

  // Chart series: one line per platform in the unified view (mirrors the
  // internal ads dashboard), a single coral series otherwise.
  const chartSeries = useMemo<TrendSeries[] | null>(() => {
    if (!timelineQuery.data || !timelineRows) return null;
    if (selection !== ALL_ACCOUNTS) {
      return [{ key: 'value', label: 'Current period', color: '#eb3514', rows: timelineRows }];
    }
    const scoped = new Set(currencyScope.scopedIds);
    const byPlatform = new Map<string, TimelineRow[][]>();
    selectedIds.forEach((id, i) => {
      if (!scoped.has(id)) return;
      const platform = adsAccounts.find((a) => a._id === id)?.platform;
      const rows = timelineQuery.data?.[i]?.rows;
      if (!platform || !rows) return;
      const familyKey = PLATFORM_SERIES[platform]?.label ?? platform;
      byPlatform.set(familyKey, [...(byPlatform.get(familyKey) ?? []), rows]);
    });
    const series = [...byPlatform.entries()].map(([label, rowSets]) => ({
      key: label,
      label,
      color:
        Object.values(PLATFORM_SERIES).find((p) => p.label === label)?.color ?? '#eb3514',
      rows: mergeRows(rowSets),
    }));
    if (series.length <= 1) {
      return [{ key: 'value', label: 'Current period', color: '#eb3514', rows: timelineRows }];
    }
    return series;
  }, [timelineQuery.data, timelineRows, selection, selectedIds, adsAccounts, currencyScope.scopedIds]);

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
          ) : !accountsQuery.isLoading && !treeQuery.isLoading && adsAccounts.length === 0 ? (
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
                  {isMixedCurrency && selection === ALL_ACCOUNTS && (
                    <div className="flex overflow-hidden rounded-xl border border-cream-muted bg-white">
                      {currencies.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setCurrencyPick(c)}
                          aria-pressed={currency === c}
                          className={`px-3 py-1.5 font-mono text-xs transition-colors ${
                            currency === c
                              ? 'bg-charcoal text-white'
                              : 'text-charcoal-muted hover:bg-cream'
                          }`}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  )}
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
        onAdClick={setDetailAd}
      />
      <AdDetailSheet treeAd={detailAd} currency={currency} onClose={() => setDetailAd(null)} />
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
