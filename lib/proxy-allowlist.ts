const SEGMENT_RE = /^[A-Za-z0-9_-]+$/;

// Read-only allowlist: the dashboard only ever needs to list accounts and
// read ads data, so anything outside these v2 reads is refused before it can
// reach the upstream API.
export function resolveUpstreamPath(segments: string[]): string | null {
  if (segments.some((s) => !SEGMENT_RE.test(s))) return null;
  const path = segments.join('/');
  if (path === 'v2/accounts' || path === 'v2/ad-accounts' || path === 'v2/metrics/ad-accounts') {
    return path;
  }
  if (/^v2\/ad-accounts\/[^/]+\/campaigns$/.test(path)) return path;
  if (/^v2\/ads\/[^/]+(\/previews)?$/.test(path)) return path;
  return null;
}
