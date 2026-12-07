import { describe, expect, it } from 'vitest';
import { createdOf, mergeCampaignPages, pageCampaigns } from './campaigns';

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

describe('createdOf', () => {
  it('reads a time with no zone (Google, X) as UTC, like an ISO time with Z', () => {
    expect(createdOf({ createdTime: '2026-01-06 00:00:00' })).toBe(Date.parse('2026-01-06T00:00:00Z'));
    expect(createdOf({ createdTime: '2026-01-06T00:00:00+0000' })).toBe(Date.parse('2026-01-06T00:00:00Z'));
    expect(createdOf({ createdTime: '2026-01-06T01:00:00+01:00' })).toBe(Date.parse('2026-01-06T00:00:00Z'));
  });

  it('scores a missing or unreadable time as 0', () => {
    expect(createdOf({})).toBe(0);
    expect(createdOf({ createdTime: 'soon' })).toBe(0);
  });
});

describe('mergeCampaignPages', () => {
  it('keeps a top spender created before the first created page and drops duplicates', () => {
    const newest = { platformCampaignId: 'c-new', metrics: { spend: 5 } };
    const both = { platformCampaignId: 'c-both', metrics: { spend: 50 } };
    const oldSpender = { platformCampaignId: 'c-old', metrics: { spend: 5933 } };
    const merged = mergeCampaignPages([
      [newest, both],
      [oldSpender, both],
    ]);
    expect(merged).toEqual([newest, both, oldSpender]);
  });

  it('keeps campaigns that carry no platform id', () => {
    const noId = { campaignName: 'draft' };
    expect(mergeCampaignPages([[noId], [noId]])).toEqual([noId, noId]);
  });
});
