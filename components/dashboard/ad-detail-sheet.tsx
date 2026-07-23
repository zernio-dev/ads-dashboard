'use client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { fmtCompact, fmtCurrency, fmtPct } from '@/lib/format';
import { useZernioQuery } from '@/lib/zernio/use-zernio-query';
import {
  PLATFORM_LABELS,
  type AdDetail,
  type AdMetrics,
  type AdPreviewsResponse,
  type TreeAd,
} from '@/lib/zernio/types';

function MetricCell({ label, value, isMoney }: { label: string; value: string; isMoney?: boolean }) {
  return (
    <div className="min-w-0 space-y-0.5">
      <p className="truncate font-mono text-[11px] font-bold uppercase tracking-wide text-charcoal-muted">
        {label}
      </p>
      <p className={`text-lg font-semibold tabular-nums text-charcoal ${isMoney ? 'amount' : ''}`}>
        {value}
      </p>
    </div>
  );
}

function AdMetricsGrid({ metrics, currency }: { metrics: AdMetrics; currency: string }) {
  const m = metrics;
  const cells = [
    { label: 'Spend', value: fmtCurrency(m.spend ?? 0, currency), isMoney: true },
    { label: 'Impressions', value: fmtCompact(m.impressions ?? 0) },
    { label: 'Clicks', value: fmtCompact(m.clicks ?? 0) },
    { label: 'CTR', value: fmtPct(m.ctr ?? 0) },
    { label: 'CPC', value: fmtCurrency(m.cpc ?? 0, currency), isMoney: true },
    { label: 'CPM', value: fmtCurrency(m.cpm ?? 0, currency), isMoney: true },
    { label: 'Conversions', value: fmtCompact(m.conversions ?? 0) },
    { label: 'ROAS', value: `${(m.roas ?? 0).toFixed(2)}x` },
  ];
  const videoCells = m.videoPlayActions
    ? [
        { label: 'Video plays', value: fmtCompact(m.videoPlayActions) },
        { label: '25% watched', value: fmtCompact(m.videoP25WatchedActions ?? 0) },
        { label: '50% watched', value: fmtCompact(m.videoP50WatchedActions ?? 0) },
        { label: '100% watched', value: fmtCompact(m.videoP100WatchedActions ?? 0) },
      ]
    : [];
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl bg-cream/60 p-4 sm:grid-cols-3">
      {[...cells, ...videoCells].map((c) => (
        <MetricCell
          key={c.label}
          label={c.label}
          value={c.value}
          isMoney={'isMoney' in c && c.isMoney === true}
        />
      ))}
    </div>
  );
}

function CreativePane({ ad }: { ad: AdDetail }) {
  const creative = ad.creative;
  if (!creative) {
    return <p className="text-sm text-charcoal-muted">No creative data.</p>;
  }
  const image = creative.imageUrl || creative.thumbnailUrl || creative.pinterestImageUrl;
  return (
    <div className="space-y-3">
      {image && (
        // eslint-disable-next-line @next/next/no-img-element -- remote ad CDN images have unknown hosts
        <img src={image} alt="Ad creative" className="max-h-80 w-full rounded-lg object-contain" />
      )}
      {(creative.body || creative.googleHeadline) && (
        <p className="whitespace-pre-wrap text-sm text-charcoal">
          {creative.googleHeadline ? `${creative.googleHeadline}\n` : ''}
          {creative.body ?? creative.googleDescription ?? ''}
        </p>
      )}
      {creative.linkUrl && (
        <a
          href={creative.linkUrl}
          target="_blank"
          rel="noreferrer"
          className="block truncate text-sm text-charcoal-muted underline underline-offset-4"
        >
          {creative.linkUrl}
        </a>
      )}
    </div>
  );
}

/**
 * Meta returns an <iframe> snippet pointing at facebook.com's preview
 * renderer. Only the src is extracted and rendered in a sandboxed iframe of
 * our own, so no upstream HTML is ever injected into the page.
 */
function previewSrc(html: string): string | null {
  const match = /<iframe[^>]*\ssrc=["']([^"']+)["']/i.exec(html);
  if (!match) return null;
  const src = match[1].replace(/&amp;/g, '&');
  try {
    const url = new URL(src);
    if (url.protocol !== 'https:' || !/(^|\.)facebook\.com$/.test(url.hostname)) return null;
    return url.toString();
  } catch {
    return null;
  }
}

function PreviewPane({ adId }: { adId: string }) {
  const { data, error, isLoading } = useZernioQuery<AdPreviewsResponse>(
    `v1/ads/${adId}/preview`,
  );
  if (isLoading) return <Skeleton className="h-96 w-full" />;
  const iframeHtml = data?.previews?.find((p) => p.html)?.html;
  const src = iframeHtml ? previewSrc(iframeHtml) : null;
  if (error || !src) {
    return (
      <p className="text-sm text-charcoal-muted">
        No platform preview available for this ad.
      </p>
    );
  }
  return (
    <iframe
      src={src}
      sandbox="allow-scripts allow-same-origin"
      className="h-[600px] w-full rounded-lg border-0"
      title="Platform ad preview"
    />
  );
}

export function AdDetailSheet({
  treeAd,
  currency,
  onClose,
}: {
  /** The tree node the drawer was opened from. Its metrics are the
   *  date-range-scoped Tinybird numbers the table showed; the detail fetch
   *  only carries the ad doc's cached lifetime metrics, which can be stale
   *  or empty, so the tree metrics win. */
  treeAd: TreeAd | null;
  currency: string;
  onClose: () => void;
}) {
  const adId = treeAd?._id ?? null;
  // The endpoint wraps the payload: { ad: {...} }
  const { data, error, isLoading } = useZernioQuery<{ ad: AdDetail }>(
    adId ? `v1/ads/${adId}` : null,
  );
  const ad = data?.ad ?? null;
  const metrics = treeAd?.metrics && Object.keys(treeAd.metrics).length > 0
    ? treeAd.metrics
    : (ad?.metrics ?? {});

  return (
    <Sheet open={!!adId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        {isLoading && (
          <div className="space-y-3 p-4">
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-40 w-full" />
          </div>
        )}
        {error && (
          <p className="p-4 text-sm text-coral">{error.message}</p>
        )}
        {ad && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                <span className="min-w-0 truncate" title={ad.name}>
                  {ad.name || 'Ad'}
                </span>
                <StatusBadge status={ad.status} />
              </SheetTitle>
              <SheetDescription>
                {PLATFORM_LABELS[ad.platform ?? ''] ?? ad.platform}
                {ad.rejectionReason ? ` · Rejected: ${ad.rejectionReason}` : ''}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-5 px-4 pb-8">
              <AdMetricsGrid metrics={metrics} currency={currency} />
              {/* The preview endpoint is Meta-only (501 elsewhere), so the
                  tab is hidden for other platforms. */}
              {ad.platform === 'facebook' || ad.platform === 'instagram' ? (
                <Tabs defaultValue="creative">
                  <TabsList>
                    <TabsTrigger value="creative">Creative</TabsTrigger>
                    <TabsTrigger value="preview">Platform preview</TabsTrigger>
                  </TabsList>
                  <TabsContent value="creative" className="pt-3">
                    <CreativePane ad={ad} />
                  </TabsContent>
                  <TabsContent value="preview" className="pt-3">
                    {adId && <PreviewPane adId={adId} />}
                  </TabsContent>
                </Tabs>
              ) : (
                <CreativePane ad={ad} />
              )}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
