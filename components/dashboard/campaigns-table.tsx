'use client';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PlatformIcon } from '@/components/platform-icon';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { fmtCompact, fmtCurrency, fmtPct } from '@/lib/format';
import type { TreeSort } from '@/lib/campaigns';
import type { TreeCampaign, TreePagination } from '@/lib/zernio/types';

const SORT_OPTIONS: { value: TreeSort; label: string }[] = [
  { value: 'spend_desc', label: 'Highest spend' },
  { value: 'spend_asc', label: 'Lowest spend' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
];

const HEAD_CLASS =
  'font-mono text-[11px] font-bold uppercase tracking-wide text-charcoal-muted';

export function CampaignsTable({
  campaigns,
  pagination,
  sort,
  onSortChange,
  page,
  onPageChange,
  onCampaignClick,
  isLoading,
  isTruncated,
}: {
  campaigns: TreeCampaign[] | null;
  pagination: TreePagination | undefined;
  sort: TreeSort;
  onSortChange: (s: TreeSort) => void;
  page: number;
  onPageChange: (p: number) => void;
  onCampaignClick: (c: TreeCampaign) => void;
  isLoading: boolean;
  isTruncated: boolean;
}) {
  const totalPages = pagination?.pages ?? 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="font-mono text-xs font-bold uppercase tracking-wide text-charcoal-muted">
          Campaigns
        </span>
        <Select value={sort} onValueChange={(v) => onSortChange(v as TreeSort)}>
          <SelectTrigger className="w-40 rounded-xl border-cream-muted bg-white font-mono text-xs" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value} className="font-mono text-xs">
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow className="border-cream-muted hover:bg-transparent">
              <TableHead className={HEAD_CLASS}>Campaign</TableHead>
              <TableHead className={`${HEAD_CLASS} text-right`}>Ads</TableHead>
              <TableHead className={`${HEAD_CLASS} text-right`}>Spend</TableHead>
              <TableHead className={`${HEAD_CLASS} text-right`}>Impr.</TableHead>
              <TableHead className={`${HEAD_CLASS} text-right`}>Clicks</TableHead>
              <TableHead className={`${HEAD_CLASS} text-right`}>CTR</TableHead>
              <TableHead className={`${HEAD_CLASS} text-right`}>Conv.</TableHead>
              <TableHead className={`${HEAD_CLASS} text-right`}>ROAS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading || !campaigns ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i} className="border-cream-muted">
                  <TableCell colSpan={8}>
                    <Skeleton className="h-6 w-full bg-cream" />
                  </TableCell>
                </TableRow>
              ))
            ) : campaigns.length === 0 ? (
              <TableRow className="border-cream-muted">
                <TableCell colSpan={8} className="py-10 text-center text-charcoal-muted">
                  No campaigns found for this account and period.
                </TableCell>
              </TableRow>
            ) : (
              campaigns.map((c) => {
                const m = c.metrics ?? {};
                const currency = c.currency ?? 'USD';
                return (
                  <TableRow
                    key={`${c.platform}-${c.platformCampaignId}`}
                    className="cursor-pointer border-cream-muted hover:bg-cream/60"
                    onClick={() => onCampaignClick(c)}
                  >
                    <TableCell className="max-w-72 py-3">
                      <div className="flex items-center gap-2.5">
                        <PlatformIcon platform={c.platform} className="size-4 shrink-0" />
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-medium text-charcoal" title={c.campaignName}>
                              {c.campaignName || 'Ungrouped'}
                            </span>
                            <StatusBadge status={c.status} />
                          </div>
                          {(c.platformAdAccountName || c.reviewStatus === 'in_review') && (
                            <p className="truncate font-mono text-[11px] text-charcoal-muted">
                              {c.platformAdAccountName ?? ''}
                              {c.reviewStatus === 'in_review'
                                ? `${c.platformAdAccountName ? ' · ' : ''}in platform review`
                                : ''}
                            </p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-charcoal-muted">
                      {c.adCount ?? 0}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-charcoal">
                      <span className="amount">{fmtCurrency(m.spend ?? 0, currency)}</span>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-charcoal-muted">
                      {fmtCompact(m.impressions ?? 0)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-charcoal-muted">
                      {fmtCompact(m.clicks ?? 0)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-charcoal-muted">
                      {fmtPct(m.ctr ?? 0)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-charcoal-muted">
                      {fmtCompact(m.conversions ?? 0)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-charcoal">
                      {(m.roas ?? 0).toFixed(2)}x
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {isTruncated && (
        <p className="font-mono text-xs text-charcoal-muted">
          Some ad accounts have more campaigns than one page: this list holds the first page of
          their newest campaigns and the first page of those that spent in this period.
        </p>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 font-mono text-xs text-charcoal-muted">
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-cream-muted bg-white font-mono text-xs"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Prev
          </Button>
          <span className="tabular-nums">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-cream-muted bg-white font-mono text-xs"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
