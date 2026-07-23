'use client';

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { fmtCompact, fmtCurrency, fmtPct } from '@/lib/format';
import {
  PLATFORM_LABELS,
  type AdMetrics,
  type TreeAd,
  type TreeCampaign,
} from '@/lib/zernio/types';

function MetricsInline({ metrics, currency }: { metrics?: AdMetrics; currency: string }) {
  const m = metrics ?? {};
  return (
    <p className="text-xs tabular-nums text-charcoal-muted">
      <span className="amount">{fmtCurrency(m.spend ?? 0, currency)}</span> ·{' '}
      {fmtCompact(m.impressions ?? 0)} impr · {fmtCompact(m.clicks ?? 0)} clicks ·{' '}
      {fmtPct(m.ctr ?? 0)} CTR
    </p>
  );
}

const bySpendDesc = (a: { metrics?: AdMetrics }, b: { metrics?: AdMetrics }) =>
  (b.metrics?.spend ?? 0) - (a.metrics?.spend ?? 0);

export function CampaignDrillSheet({
  campaign,
  onClose,
  onAdClick,
}: {
  campaign: TreeCampaign | null;
  onClose: () => void;
  onAdClick: (ad: TreeAd) => void;
}) {
  const currency = campaign?.currency ?? 'USD';
  const adSets = [...(campaign?.adSets ?? [])].sort(bySpendDesc);
  return (
    <Sheet open={!!campaign} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        {campaign && (
          <>
            <SheetHeader>
              <SheetTitle className="flex items-center gap-2">
                {campaign.campaignName || 'Ungrouped'}
                <StatusBadge status={campaign.status} />
              </SheetTitle>
              <SheetDescription>
                {PLATFORM_LABELS[campaign.platform ?? ''] ?? campaign.platform}
                {campaign.platformObjective ? ` · ${campaign.platformObjective}` : ''}
                {campaign.budget?.amount ? (
                  <>
                    {' · '}
                    <span className="amount">
                      {fmtCurrency(campaign.budget.amount, currency)}
                    </span>{' '}
                    {campaign.budget.type ?? ''} budget
                  </>
                ) : (
                  ''
                )}
              </SheetDescription>
            </SheetHeader>

            <div className="space-y-5 px-4 pb-8">
              <MetricsInline metrics={campaign.metrics} currency={currency} />
              <Separator />
              {adSets.map((adSet) => (
                <div key={adSet.platformAdSetId ?? 'ungrouped'} className="space-y-2">
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium text-charcoal">
                      {adSet.adSetName || 'Ungrouped ad set'}
                    </h3>
                    <StatusBadge status={adSet.status} />
                  </div>
                  <MetricsInline metrics={adSet.metrics} currency={currency} />
                  <div className="space-y-1">
                    {[...(adSet.ads ?? [])].sort(bySpendDesc).map((ad) => (
                      <button
                        key={ad._id}
                        type="button"
                        onClick={() => onAdClick(ad)}
                        className="flex w-full items-center gap-3 rounded-xl border border-cream-muted p-2 text-left transition-colors hover:bg-cream/60"
                      >
                        {ad.creative?.thumbnailUrl && (
                          // eslint-disable-next-line @next/next/no-img-element -- remote ad CDN thumbnails have unknown hosts
                          <img
                            src={ad.creative.thumbnailUrl}
                            alt=""
                            className="size-10 shrink-0 rounded object-cover"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-charcoal" title={ad.name}>
                            {ad.name || ad._id}
                          </p>
                          <MetricsInline metrics={ad.metrics} currency={currency} />
                        </div>
                        <StatusBadge status={ad.status} />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
