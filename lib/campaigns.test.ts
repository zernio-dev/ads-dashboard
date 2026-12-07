import { describe, expect, it } from 'vitest';
import { pageCampaigns } from './campaigns';

const campaign = (name: string, spend: number, createdTime: string) => ({
  campaignName: name,
  createdTime,
  metrics: { spend },
});

describe('pageCampaigns', () => {
  const sets = [
    [campaign('a', 10, '2026-01-01 00:00:00'), campaign('b', 30, '2026-03-01 00:00:00')],
    [campaign('c', 20, '2026-02-01T00:00:00Z')],
  ];

  it('merges every ad account and sorts by spend', () => {
    const res = pageCampaigns({ campaignSets: sets, sort: 'spend_desc', page: 1, limit: 2 });
    expect(res.campaigns.map((c) => c.campaignName)).toEqual(['b', 'c']);
    expect(res.pagination).toEqual({ page: 1, limit: 2, total: 3, pages: 2 });
  });

  it('pages and sorts by creation time', () => {
    const res = pageCampaigns({ campaignSets: sets, sort: 'oldest', page: 2, limit: 2 });
    expect(res.campaigns.map((c) => c.campaignName)).toEqual(['b']);
  });

  it('answers one empty page when there are no campaigns', () => {
    const res = pageCampaigns({ campaignSets: [], sort: 'newest', page: 1, limit: 20 });
    expect(res).toEqual({ campaigns: [], pagination: { page: 1, limit: 20, total: 0, pages: 1 } });
  });
});
