import { describe, expect, it } from 'vitest';
import { resolveUpstreamPath } from './proxy-allowlist';

describe('resolveUpstreamPath', () => {
  it('allows the account and ad account lists exactly', () => {
    expect(resolveUpstreamPath(['v2', 'accounts'])).toBe('v2/accounts');
    expect(resolveUpstreamPath(['v2', 'ad-accounts'])).toBe('v2/ad-accounts');
    expect(resolveUpstreamPath(['v2', 'metrics', 'ad-accounts'])).toBe('v2/metrics/ad-accounts');
  });

  it('allows campaigns, ads and ad previews', () => {
    expect(resolveUpstreamPath(['v2', 'ad-accounts', 'abc123', 'campaigns'])).toBe(
      'v2/ad-accounts/abc123/campaigns',
    );
    expect(resolveUpstreamPath(['v2', 'ads', 'abc123'])).toBe('v2/ads/abc123');
    expect(resolveUpstreamPath(['v2', 'ads', 'abc123', 'previews'])).toBe('v2/ads/abc123/previews');
  });

  it('rejects everything else', () => {
    expect(resolveUpstreamPath(['v1', 'accounts'])).toBeNull();
    expect(resolveUpstreamPath(['v2', 'posts'])).toBeNull();
    expect(resolveUpstreamPath(['v2', 'accounts', 'x'])).toBeNull();
    expect(resolveUpstreamPath(['v2', 'ads', 'abc123', 'comments'])).toBeNull();
    expect(resolveUpstreamPath(['v2', 'ad-accounts', 'abc123', 'audiences'])).toBeNull();
    expect(resolveUpstreamPath(['v2'])).toBeNull();
    expect(resolveUpstreamPath([])).toBeNull();
  });

  it('rejects traversal and encoded junk', () => {
    expect(resolveUpstreamPath(['v2', 'ads', '..', 'posts'])).toBeNull();
    expect(resolveUpstreamPath(['v2', 'ads', 'a?b'])).toBeNull();
    expect(resolveUpstreamPath(['v2', 'ads', 'a/b'])).toBeNull();
    expect(resolveUpstreamPath(['v2', 'ads', '.'])).toBeNull();
  });
});
