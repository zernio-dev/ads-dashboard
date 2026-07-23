import { describe, expect, it } from 'vitest';
import { resolveUpstreamPath } from './proxy-allowlist';

describe('resolveUpstreamPath', () => {
  it('allows v1/accounts exactly', () => {
    expect(resolveUpstreamPath(['v1', 'accounts'])).toBe('v1/accounts');
  });

  it('allows v1/ads and nested paths', () => {
    expect(resolveUpstreamPath(['v1', 'ads'])).toBe('v1/ads');
    expect(resolveUpstreamPath(['v1', 'ads', 'tree'])).toBe('v1/ads/tree');
    expect(resolveUpstreamPath(['v1', 'ads', 'abc123', 'preview'])).toBe('v1/ads/abc123/preview');
  });

  it('rejects everything else', () => {
    expect(resolveUpstreamPath(['v1', 'posts'])).toBeNull();
    expect(resolveUpstreamPath(['v1', 'accounts', 'x'])).toBeNull();
    expect(resolveUpstreamPath(['v1'])).toBeNull();
    expect(resolveUpstreamPath([])).toBeNull();
  });

  it('rejects traversal and encoded junk', () => {
    expect(resolveUpstreamPath(['v1', 'ads', '..', 'posts'])).toBeNull();
    expect(resolveUpstreamPath(['v1', 'ads', 'a?b'])).toBeNull();
    expect(resolveUpstreamPath(['v1', 'ads', 'a/b'])).toBeNull();
    expect(resolveUpstreamPath(['v1', 'ads', '.'])).toBeNull();
  });
});
