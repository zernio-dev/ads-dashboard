import type { TreeCampaign, TreePagination } from './zernio/types';

export type TreeSort = 'newest' | 'oldest' | 'spend_desc' | 'spend_asc';

export const API_SORT: Record<TreeSort, string> = {
  newest: 'created-desc',
  oldest: 'created-asc',
  spend_desc: 'spend-desc',
  spend_asc: 'spend-asc',
};

const spendOf = (c: TreeCampaign) => c.metrics?.spend ?? 0;
const createdOf = (c: TreeCampaign) => Date.parse(c.createdTime ?? '') || 0;

const COMPARE: Record<TreeSort, (a: TreeCampaign, b: TreeCampaign) => number> = {
  newest: (a, b) => createdOf(b) - createdOf(a),
  oldest: (a, b) => createdOf(a) - createdOf(b),
  spend_desc: (a, b) => spendOf(b) - spendOf(a),
  spend_asc: (a, b) => spendOf(a) - spendOf(b),
};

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
