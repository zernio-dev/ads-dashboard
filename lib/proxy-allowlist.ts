const SEGMENT_RE = /^[A-Za-z0-9_-]+$/;

// Read-only allowlist: the dashboard only ever needs to list accounts and
// read ads data, so anything outside v1/accounts and v1/ads/** is refused
// before it can reach the upstream API.
export function resolveUpstreamPath(segments: string[]): string | null {
  if (segments.some((s) => !SEGMENT_RE.test(s))) return null;
  const path = segments.join('/');
  if (path === 'v1/accounts') return path;
  if (path === 'v1/ads' || path.startsWith('v1/ads/')) return path;
  return null;
}
