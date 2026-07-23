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
import { StatusBadge } from '@/components/dashboard/status-badge';
import { fmtCompact, fmtCurrency, fmtPct } from '@/lib/format';
import { PLATFORM_LABELS, type TreeCampaign, type TreePagination } from '@/lib/zernio/types';

export type TreeSort = 'newest' | 'oldest' | 'spend_desc' | 'spend_asc';

const SORT_OPTIONS: { value: TreeSort; label: string }[] = [
  { value: 'spend_desc', label: 'Highest spend' },
  { value: 'spend_asc', label: 'Lowest spend' },
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
];

export function CampaignsTable({
  campaigns,
  pagination,
  sort,
  onSortChange,
  page,
  onPageChange,
  onCampaignClick,
  isLoading,
}: {
  campaigns: TreeCampaign[] | null;
  pagination: TreePagination | undefined;
  sort: TreeSort;
  onSortChange: (s: TreeSort) => void;
  page: number;
  onPageChange: (p: number) => void;
  onCampaignClick: (c: TreeCampaign) => void;
  isLoading: boolean;
}) {
  const totalPages = pagination?.pages ?? 1;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-neutral-900 dark:text-white">Campaigns</h2>
        <Select value={sort} onValueChange={(v) => onSortChange(v as TreeSort)}>
          <SelectTrigger className="w-40" size="sm">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {SORT_OPTIONS.map((o) => (
              <SelectItem key={o.value} value={o.value}>
                {o.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-neutral-200 dark:border-neutral-800">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Campaign</TableHead>
              <TableHead className="text-right">Ads</TableHead>
              <TableHead className="text-right">Spend</TableHead>
              <TableHead className="text-right">Impressions</TableHead>
              <TableHead className="text-right">Clicks</TableHead>
              <TableHead className="text-right">CTR</TableHead>
              <TableHead className="text-right">Conv.</TableHead>
              <TableHead className="text-right">ROAS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading || !campaigns ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell colSpan={8}>
                    <Skeleton className="h-6 w-full" />
                  </TableCell>
                </TableRow>
              ))
            ) : campaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="py-8 text-center text-neutral-500 dark:text-neutral-400">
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
                    className="cursor-pointer"
                    onClick={() => onCampaignClick(c)}
                  >
                    <TableCell className="max-w-72">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-medium text-neutral-900 dark:text-white">
                          {c.campaignName || 'Ungrouped'}
                        </span>
                        <StatusBadge status={c.status} />
                      </div>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {PLATFORM_LABELS[c.platform ?? ''] ?? c.platform}
                        {c.platformAdAccountName ? ` · ${c.platformAdAccountName}` : ''}
                        {c.reviewStatus === 'in_review' ? ' · In platform review' : ''}
                      </p>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{c.adCount ?? 0}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtCurrency(m.spend ?? 0, currency)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtCompact(m.impressions ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtCompact(m.clicks ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{fmtPct(m.ctr ?? 0)}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtCompact(m.conversions ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {(m.roas ?? 0).toFixed(2)}x
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-sm text-neutral-500 dark:text-neutral-400">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Previous
          </Button>
          <span className="tabular-nums">
            {page} / {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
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
