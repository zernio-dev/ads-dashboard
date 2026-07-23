'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AccountPicker } from '@/components/dashboard/account-picker';
import { AccountsPanel } from '@/components/dashboard/accounts-panel';
import { AdDetailSheet } from '@/components/dashboard/ad-detail-sheet';
import { BackfillBanner } from '@/components/dashboard/backfill-banner';
import { CampaignDrillSheet } from '@/components/dashboard/campaign-drill-sheet';
import { CampaignsTable, type TreeSort } from '@/components/dashboard/campaigns-table';
import { DashboardHeader } from '@/components/dashboard/header';
import { DateRangePicker } from '@/components/dashboard/date-range-picker';
import { OverviewCards } from '@/components/dashboard/overview-cards';
import { TrendChart } from '@/components/dashboard/trend-chart';
import { UpsellGate } from '@/components/dashboard/upsell-gate';
import { presetWindow, prevWindow } from '@/lib/date-range';
import { sumRows, type Bucket } from '@/lib/metrics';
import { useZernioQuery } from '@/lib/zernio/use-zernio-query';
import {
  ADS_PLATFORMS,
  type AccountsResponse,
  type TimelineResponse,
  type TreeCampaign,
  type TreeResponse,
} from '@/lib/zernio/types';

export default function DashboardPage() {
  const [pickedAccountId, setPickedAccountId] = useState<string | null>(null);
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

  const accountId = pickedAccountId ?? adsAccounts[0]?._id ?? null;

  const range = useMemo(() => presetWindow(preset), [preset]);
  const compareRange = useMemo(() => prevWindow(range), [range]);

  const timelineQuery = useZernioQuery<TimelineResponse>(
    accountId ? 'v1/ads/timeline' : null,
    { accountId: accountId ?? undefined, fromDate: range.from, toDate: range.to },
  );
  const compareQuery = useZernioQuery<TimelineResponse>(
    accountId && compareOn ? 'v1/ads/timeline' : null,
    { accountId: accountId ?? undefined, fromDate: compareRange.from, toDate: compareRange.to },
  );
  const treeQuery = useZernioQuery<TreeResponse>(
    accountId ? 'v1/ads/tree' : null,
    {
      accountId: accountId ?? undefined,
      fromDate: range.from,
      toDate: range.to,
      page,
      limit: 20,
      sort,
    },
  );

  const rateLimited = [accountsQuery, timelineQuery, compareQuery, treeQuery].find(
    (q) => q.error?.status === 429,
  );
  useEffect(() => {
    if (rateLimited) {
      toast.warning('Rate limited by the API. Give it a moment and retry.');
    }
  }, [rateLimited]);

  const totals = timelineQuery.data ? sumRows(timelineQuery.data.rows) : null;
  const compareTotals =
    compareOn && compareQuery.data ? sumRows(compareQuery.data.rows) : null;
  const currency = treeQuery.data?.campaigns?.[0]?.currency ?? 'USD';
  const isBackfilling = timelineQuery.isBackfilling || treeQuery.isBackfilling;
  const adsAccessDenied = [timelineQuery, treeQuery].some((q) => q.error?.status === 403);

  return (
    <div className="flex min-h-screen flex-1 flex-col bg-neutral-50 dark:bg-neutral-950">
      <DashboardHeader>
        <AccountPicker
          accounts={adsAccounts}
          value={accountId}
          onChange={(id) => {
            setPickedAccountId(id);
            setPage(1);
          }}
        />
      </DashboardHeader>

      {adsAccessDenied ? (
        <UpsellGate />
      ) : (
        <main className="mx-auto w-full max-w-6xl flex-1 space-y-4 px-4 py-6">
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

          {isBackfilling && <BackfillBanner />}

          {!accountsQuery.isLoading && adsAccounts.length === 0 ? (
            <div className="py-12 text-center text-neutral-500 dark:text-neutral-400">
              <p className="font-medium">No ad accounts connected</p>
              <p className="mt-1 text-sm">
                Connect an ad platform in your{' '}
                <a
                  href="https://zernio.com/dashboard"
                  className="underline underline-offset-4"
                  target="_blank"
                  rel="noreferrer"
                >
                  Zernio dashboard
                </a>{' '}
                and come back.
              </p>
            </div>
          ) : (
            <Tabs defaultValue="overview">
              <TabsList>
                <TabsTrigger value="overview">Overview</TabsTrigger>
                <TabsTrigger value="campaigns">Campaigns</TabsTrigger>
                <TabsTrigger value="accounts">Accounts</TabsTrigger>
              </TabsList>

              <TabsContent value="overview" className="space-y-4 pt-3">
                <OverviewCards
                  totals={totals}
                  compareTotals={compareTotals}
                  currency={currency}
                  isLoading={timelineQuery.isLoading}
                />
                {timelineQuery.error ? (
                  <ErrorCard message={timelineQuery.error.message} onRetry={timelineQuery.refetch} />
                ) : (
                  <TrendChart
                    rows={timelineQuery.data?.rows ?? null}
                    compareRows={compareOn ? (compareQuery.data?.rows ?? null) : null}
                    bucket={bucket}
                    currency={currency}
                    isLoading={timelineQuery.isLoading}
                  />
                )}
              </TabsContent>

              <TabsContent value="campaigns" className="pt-3">
                {treeQuery.error ? (
                  <ErrorCard message={treeQuery.error.message} onRetry={treeQuery.refetch} />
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
              </TabsContent>

              <TabsContent value="accounts" className="pt-3">
                <AccountsPanel accounts={adsAccounts} />
              </TabsContent>
            </Tabs>
          )}
        </main>
      )}

      <CampaignDrillSheet
        campaign={drillCampaign}
        onClose={() => setDrillCampaign(null)}
        onAdClick={(ad) => setDetailAdId(ad._id)}
      />
      <AdDetailSheet adId={detailAdId} currency={currency} onClose={() => setDetailAdId(null)} />
    </div>
  );
}

function ErrorCard({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-6 text-center dark:border-red-900 dark:bg-red-950">
      <p className="text-sm text-red-700 dark:text-red-300">{message}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-2 text-sm font-medium text-red-800 underline underline-offset-4 dark:text-red-200"
      >
        Retry
      </button>
    </div>
  );
}
