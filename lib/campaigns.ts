import type { TreeCampaign, TreePagination } from './zernio/types';

export type TreeSort = 'newest' | 'oldest' | 'spend_desc' | 'spend_asc';

const spendOf = (c: TreeCampaign) => c.metrics?.spend ?? 0;

const ZONE_RE = /(Z|[+-]\d{2}:?\d{2})$/;

export function createdOf(c: TreeCampaign): number {
  const raw = c.createdTime?.trim().replace(' ', 'T');
  if (!raw) return 0;
  return Date.parse(ZONE_RE.test(raw) ? raw : `${raw}Z`) || 0;
}

const COMPARE: Record<TreeSort, (a: TreeCampaign, b: TreeCampaign) => number> = {
  newest: (a, b) => createdOf(b) - createdOf(a),
  oldest: (a, b) => createdOf(a) - createdOf(b),
  spend_desc: (a, b) => spendOf(b) - spendOf(a),
  spend_asc: (a, b) => spendOf(a) - spendOf(b),
};

export const CAMPAIGN_PAGE_SORTS = ['created-desc', 'spend-desc'] as const;

export function mergeCampaignPages(pages: TreeCampaign[][]): TreeCampaign[] {
  const seen = new Set<string>();
  return pages.flat().filter((c) => {
    if (!c.platformCampaignId) return true;
    if (seen.has(c.platformCampaignId)) return false;
    seen.add(c.platformCampaignId);
    return true;
  });
}

export function pageCampaigns({
  campaignSets,
  sort,
  page,
  limit,
}: {
  campaignSets: TreeCampaign[][];
  sort: TreeSort;
  page: number;
  limit: number;
}): { campaigns: TreeCampaign[]; pagination: TreePagination } {
  const all = campaignSets.flat().sort(COMPARE[sort]);
  const pages = Math.max(1, Math.ceil(all.length / limit));
  return {
    campaigns: all.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, total: all.length, pages },
  };
}
