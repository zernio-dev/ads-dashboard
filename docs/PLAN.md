# Open-Source Ads Dashboard Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build `zernio-dev/ads-dashboard`, a standalone open-source Next.js dashboard where a Zernio customer pastes their API key and sees their ads data (overview, trends, campaigns, ad detail, accounts) via the public `/v1/ads/*` API.

**Architecture:** Fresh Next.js App Router app in a NEW repo at `~/GitHub/ads-dashboard` (NOT inside Schedule-Posts-API). No database. A stateless GET-only proxy route forwards allowlisted paths to `https://zernio.com/api/v1/...`, attaching the API key from an `x-zernio-key` request header (browser localStorage) or `ZERNIO_API_KEY` env (self-host). All UI data flows through a small typed client + `useZernioQuery` hook.

**Tech Stack:** Next.js 15 (App Router, TS), Tailwind v4, shadcn/ui, Recharts, Vitest. MIT license.

## Global Constraints

- New repo `~/GitHub/ads-dashboard`; never import from or modify Schedule-Posts-API (except nothing — zero main-repo changes).
- Proxy allowlist: **GET only**, upstream paths matching `v1/accounts` (exact) or `v1/ads` / `v1/ads/**`. Everything else → 404.
- API key is never logged, never persisted server-side. Header name: `x-zernio-key`.
- Upstream base URL: `ZERNIO_API_BASE` env, default `https://zernio.com/api`.
- Ads account platforms: `metaads`, `tiktokads`, `linkedinads`, `pinterestads`, `xads`, `googleads`.
- All raw `fetch` GETs include `cache: 'no-store'`.
- Light/dark theme both supported (`dark:` variants).
- No em dashes in any user-facing copy.
- Response contracts (from public/openapi.yaml, verified 2026-07-23):
  - `GET /v1/accounts` → `{ accounts: [{ _id, platform, username, displayName, profileUrl, isActive }] }`
  - `GET /v1/ads/timeline?accountId&fromDate&toDate` → `{ rows: TimelineRow[], backfillPending? }`; `TimelineRow = { date, spend, impressions, reach, clicks, engagement, ctr, cpc, cpm, conversions, costPerConversion, actions, actionValues, purchaseValue, roas }`. 202 + `Retry-After` when backfilling.
  - `GET /v1/ads/tree?accountId&fromDate&toDate&page&limit&sort` → `{ campaigns: TreeCampaign[], pagination: { page, limit, total, pages }, backfillPending? }`. Campaign: `{ platformCampaignId, platform, campaignName, status, reviewStatus, adCount, adSetCount, budget, currency, metrics, adSets: [{ platformAdSetId, adSetName, status, adCount, metrics, ads: Ad[] }] }`. `status` enum: `active|paused|pending_review|rejected|completed|cancelled|error`.
  - `GET /v1/ads/{adId}` → full Ad incl. `creative` (`thumbnailUrl, imageUrl, mediaUrls[], body, linkUrl, videoUrl, googleHeadline, ...`), `metrics`, `status`, `platform`.
  - `GET /v1/ads/{adId}/preview` → platform preview iframes (Meta).
  - Error envelope: `{ error: { code, message, param? } }` (Zernio canonical). 401/403 auth, 403 ads-access-required for missing add-on.

---

### Task 1: Scaffold repo

**Files:** entire new repo at `~/GitHub/ads-dashboard`

- [ ] `npx create-next-app@latest ads-dashboard` in `~/GitHub` with `--typescript --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-npm --turbopack`
- [ ] `npx shadcn@latest init` (defaults, neutral base) and add components: `button card input select sheet table badge skeleton sonner tabs separator`
- [ ] `npm i recharts` ; `npm i -D vitest`
- [ ] Add `vitest.config.ts` (node environment, include `lib/**/*.test.ts`), add `"test": "vitest run"` script
- [ ] Replace LICENSE with MIT (copyright Zernio), set `package.json` `license: "MIT"`, name `ads-dashboard`
- [ ] `git init` if create-next-app didn't; commit "chore: scaffold Next.js + shadcn + vitest"

### Task 2: Proxy allowlist (TDD) + proxy route

**Files:**
- Create: `lib/proxy-allowlist.ts`, `lib/proxy-allowlist.test.ts`, `app/api/zernio/[...path]/route.ts`

**Interfaces:**
- Produces: `resolveUpstreamPath(segments: string[]): string | null` — returns the joined upstream path (`v1/ads/tree`) when allowed, `null` when not.

- [ ] Write failing tests:

```ts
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
  });
});
```

- [ ] Run `npx vitest run lib/proxy-allowlist.test.ts` → FAIL (module missing)
- [ ] Implement:

```ts
const SEGMENT_RE = /^[A-Za-z0-9_.-]+$/;
const hasBadSegment = (segments: string[]) =>
  segments.some((s) => !SEGMENT_RE.test(s) || s === '.' || s === '..');

export function resolveUpstreamPath(segments: string[]): string | null {
  if (hasBadSegment(segments)) return null;
  const path = segments.join('/');
  if (path === 'v1/accounts') return path;
  if (path === 'v1/ads' || path.startsWith('v1/ads/')) return path;
  return null;
}
```

- [ ] Tests pass. Then the route (no test; it's thin transport):

```ts
import { NextRequest, NextResponse } from 'next/server';
import { resolveUpstreamPath } from '@/lib/proxy-allowlist';

const API_BASE = process.env.ZERNIO_API_BASE || 'https://zernio.com/api';

export async function GET(
  req: NextRequest,
  segmentData: { params: Promise<{ path: string[] }> },
) {
  const params = await segmentData.params;
  const upstreamPath = resolveUpstreamPath(params.path);
  if (!upstreamPath) {
    return NextResponse.json({ error: { code: 'not_found', message: 'Path not allowed' } }, { status: 404 });
  }
  const key = req.headers.get('x-zernio-key') || process.env.ZERNIO_API_KEY;
  if (!key) {
    return NextResponse.json({ error: { code: 'unauthorized', message: 'No API key provided' } }, { status: 401 });
  }
  const url = `${API_BASE}/${upstreamPath}${req.nextUrl.search}`;
  const upstream = await fetch(url, {
    headers: { Authorization: `Bearer ${key}` },
    cache: 'no-store',
  });
  const body = await upstream.text();
  const headers = new Headers({ 'content-type': upstream.headers.get('content-type') || 'application/json' });
  const retryAfter = upstream.headers.get('retry-after');
  if (retryAfter) headers.set('retry-after', retryAfter);
  return new NextResponse(body, { status: upstream.status, headers });
}
```

- [ ] Commit "feat: stateless GET-only proxy to Zernio ads API"

### Task 3: Types, key store, client, query hook

**Files:**
- Create: `lib/zernio/types.ts`, `lib/zernio/key-store.ts`, `lib/zernio/client.ts`, `lib/zernio/client.test.ts`, `lib/zernio/use-zernio-query.ts`

**Interfaces (produced):**
- `types.ts`: `AdAccount`, `AdMetrics`, `TimelineRow`, `TreeAd`, `TreeAdSet`, `TreeCampaign`, `TreePagination`, `AdDetail`, `AdStatus`, `ADS_PLATFORMS`, `PLATFORM_LABELS` (map metaads→Meta etc.)
- `key-store.ts`: `getStoredKey(): string | null`, `setStoredKey(key: string)`, `clearStoredKey()` (localStorage key `zernio-api-key`; all guard `typeof window`)
- `client.ts`: `class ZernioApiError extends Error { status: number; code: string }`, `zernioGet<T>(path: string, params?: Record<string, string | number | undefined>): Promise<{ data: T; status: number; retryAfterSeconds: number | null }>` — builds `/api/zernio/<path>?...`, attaches `x-zernio-key` from key-store when present, `cache: 'no-store'`, throws `ZernioApiError` on !ok (parsing the `{error:{code,message}}` envelope, falling back to statusText), returns status so callers can see 202.
- `use-zernio-query.ts`: `useZernioQuery<T>(path: string | null, params?)` → `{ data, error, isLoading, isBackfilling, refetch }`. `null` path = disabled. When status is 202 or `data.backfillPending`, sets `isBackfilling` and auto-refetches after `retryAfterSeconds ?? 30` seconds. On `ZernioApiError` 401: `clearStoredKey()` + `window.location.assign('/')`.

- [ ] Write failing client tests (mock `global.fetch`):

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { zernioGet, ZernioApiError } from './client';

const mockFetch = (status: number, body: unknown, headers: Record<string, string> = {}) => {
  global.fetch = vi.fn().mockResolvedValue(
    new Response(JSON.stringify(body), { status, headers }),
  ) as unknown as typeof fetch;
};

afterEach(() => vi.restoreAllMocks());

describe('zernioGet', () => {
  it('returns parsed data and status', async () => {
    mockFetch(200, { rows: [] });
    const res = await zernioGet<{ rows: unknown[] }>('v1/ads/timeline', { accountId: 'a1' });
    expect(res.data.rows).toEqual([]);
    expect(res.status).toBe(200);
    const url = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(url).toBe('/api/zernio/v1/ads/timeline?accountId=a1');
  });
  it('drops undefined params', async () => {
    mockFetch(200, {});
    await zernioGet('v1/ads/tree', { accountId: 'a1', platform: undefined });
    const url = (global.fetch as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(url).toBe('/api/zernio/v1/ads/tree?accountId=a1');
  });
  it('surfaces Retry-After on 202', async () => {
    mockFetch(202, { rows: [], backfillPending: true }, { 'retry-after': '45' });
    const res = await zernioGet('v1/ads/timeline', { accountId: 'a1' });
    expect(res.status).toBe(202);
    expect(res.retryAfterSeconds).toBe(45);
  });
  it('throws ZernioApiError with envelope code on failure', async () => {
    mockFetch(403, { error: { code: 'ads_access_required', message: 'Ads add-on required' } });
    await expect(zernioGet('v1/ads/tree')).rejects.toMatchObject({ status: 403, code: 'ads_access_required' });
    await expect(zernioGet('v1/ads/tree')).rejects.toBeInstanceOf(ZernioApiError);
  });
});
```

- [ ] Run → FAIL; implement `client.ts` to satisfy; tests pass.
- [ ] Commit "feat: typed Zernio client, key store, query hook"

### Task 4: Metric bucketing + formatting utils (TDD)

**Files:**
- Create: `lib/metrics.ts`, `lib/metrics.test.ts`, `lib/format.ts`

**Interfaces (produced):**
- `sumRows(rows: TimelineRow[]): Totals` — sums additive fields, recomputes rates (`ctr = clicks/impressions*100`, `cpc = spend/clicks`, `cpm = spend/impressions*1000`, `costPerConversion = spend/conversions`, `roas = purchaseValue/spend`, all 0-guarded).
- `bucketRows(rows: TimelineRow[], bucket: 'day' | 'week' | 'month'): TimelineRow[]` — groups by ISO week start (Monday) / month start, sums additive fields, recomputes rates via the same helper; `day` returns input sorted by date.
- `format.ts`: `fmtCurrency(n, currency = 'USD')` (Intl, 0-2 decimals), `fmtCompact(n)` (1.2K/3.4M), `fmtPct(n)`, `fmtNumber(n)`.
- `METRIC_DEFS`: ordered list `{ key, label, kind: 'currency' | 'count' | 'pct' | 'ratio' }` for spend, impressions, clicks, conversions, ctr, cpc, cpm, roas — drives overview cards and chart metric picker.

- [ ] Tests first (bucket edges: week spanning month boundary; rates recomputed not averaged; zero guards). Sample:

```ts
it('recomputes ctr from sums, not averages', () => {
  const rows = [row({ date: '2026-07-01', clicks: 10, impressions: 100 }), row({ date: '2026-07-02', clicks: 0, impressions: 900 })];
  expect(sumRows(rows).ctr).toBe(1); // 10/1000, not avg(10%, 0%)
});
it('buckets by ISO week (Monday start)', () => {
  const rows = [row({ date: '2026-07-05' }), row({ date: '2026-07-06' })]; // Sun then Mon
  const out = bucketRows(rows, 'week');
  expect(out.map((r) => r.date)).toEqual(['2026-06-29', '2026-07-06']);
});
```

- [ ] Run → FAIL → implement → PASS → commit "feat: metric aggregation and formatting utils"

### Task 5: Key provider, connect screen, self-host detection

**Files:**
- Create: `components/providers.tsx` (`'use client'`: KeyContext {key, setKey, clearKey}, next-themes ThemeProvider, shadcn `<Toaster />`), `components/connect-card.tsx`, modify `app/layout.tsx`, replace `app/page.tsx`

**Behavior:**
- `app/page.tsx` (client): on mount, if stored key OR server env key works (probe `zernioGet('v1/accounts')` succeeds even with no stored key → env mode) redirect to `/dashboard`; else show `<ConnectCard />`.
- `<ConnectCard />`: hero copy ("Open-source ads dashboard for the Zernio API"), password-type input, Connect button → `zernioGet('v1/accounts')` with the entered key passed explicitly; on success `setStoredKey` + router.push('/dashboard'); on 401 inline error "That key didn't work"; on 403 show add-on note. Links: zernio.com API keys docs (`https://zernio.com/docs` + get-a-key anchor), GitHub repo.
- Footer note: "Your key is stored in your browser only and sent to Zernio through a stateless proxy. Read the code."
- [ ] Commit "feat: connect screen with live key validation"

### Task 6: Dashboard shell, account picker, date range, accounts panel

**Files:**
- Create: `app/dashboard/page.tsx` (client page orchestrating state: accountId, from, to, compare on/off, bucket), `components/dashboard/account-picker.tsx`, `components/dashboard/date-range-picker.tsx`, `components/dashboard/accounts-panel.tsx`, `components/dashboard/header.tsx`

**Behavior:**
- Load `v1/accounts` once; ads accounts = `accounts.filter(a => ADS_PLATFORMS.includes(a.platform))`. Empty → empty-state card "No ad accounts connected" linking to Zernio dashboard connect flow.
- Account picker: shadcn Select with platform label + username. Defaults to first.
- Date range: preset Select (Last 7 / 30 / 90 days, custom from/to date inputs) + bucket toggle (day/week/month) + "Compare previous period" switch (computes prior window of equal length).
- Accounts panel (sheet or section): every ads account with platform badge, `isActive` state dot, username, link to Zernio.
- Header: logo/title, account picker, date controls, theme toggle, disconnect button (clearKey → `/`).
- [ ] Commit "feat: dashboard shell with account + date controls"

### Task 7: Overview cards + trend chart (timeline)

**Files:**
- Create: `components/dashboard/overview-cards.tsx`, `components/dashboard/trend-chart.tsx`, `components/dashboard/backfill-banner.tsx`

**Behavior:**
- One `useZernioQuery('v1/ads/timeline', { accountId, fromDate, toDate })`; compare enabled → second query for prior window.
- Cards from `METRIC_DEFS` over `sumRows(rows)`; compare shows delta % chip (green/red, inverted for cpc/cpm/costPerConversion).
- Trend chart: Recharts `AreaChart` of `bucketRows(rows, bucket)` for a selected metric (Tabs or Select using `METRIC_DEFS`); compare series overlaid as dashed line (aligned by index). Currency ticks via `fmtCompact`. Tooltip with formatted values. Follow dataviz skill before writing chart code.
- `isBackfilling` → `<BackfillBanner />` "Zernio is syncing your ads history. This view will refresh automatically." + partial data still rendered.
- Loading: skeleton cards/chart. Error (non-401/403): inline retry card. 429: sonner toast "Rate limited by the API, retrying".
- [ ] Commit "feat: overview cards and trend chart"

### Task 8: Campaigns table + drill-down + ad detail

**Files:**
- Create: `components/dashboard/campaigns-table.tsx`, `components/dashboard/campaign-drill-sheet.tsx`, `components/dashboard/ad-detail-sheet.tsx`, `components/dashboard/status-badge.tsx`

**Behavior:**
- `useZernioQuery('v1/ads/tree', { accountId, fromDate, toDate, page, limit: 20, sort })`. Columns: Campaign (name + platform + `<StatusBadge status/>` + reviewStatus hint), Ads count, Spend, Impr., Clicks, CTR, Conv., ROAS. Sort control maps to API `sort` (`newest|oldest|spend_desc|spend_asc`). Pagination from `pagination`.
- Row click → `<CampaignDrillSheet campaign={...}>` (shadcn Sheet): campaign header (budget + currency, objective, status), ad sets list with per-adset metrics, each expandable to its `ads[]` (thumbnail from `ad.creative?.thumbnailUrl`, name, status, spend, ctr).
- Ad click → `<AdDetailSheet adId>`: `useZernioQuery('v1/ads/{adId}')` for full detail (creative body, media, linkUrl, metrics grid incl. video funnel when present) + "Preview" tab lazily fetching `v1/ads/{adId}/preview` and rendering Meta iframe (sandboxed) when available; non-Meta → creative image/video fallback.
- StatusBadge colors: active=green, paused=amber, pending_review=blue, rejected/error=red, completed/cancelled=gray (dark variants included).
- [ ] Commit "feat: campaigns table with drill-down and ad detail"

### Task 9: Error gates

**Files:**
- Create: `components/dashboard/upsell-gate.tsx`; modify `app/dashboard/page.tsx`, `lib/zernio/use-zernio-query.ts` (already handles 401)

**Behavior:**
- 403 with ads-access code from any ads query → replace dashboard body with `<UpsellGate />`: explains the Ads API access requirement, CTA link to `https://zernio.com` pricing/dashboard. (Funnel moment: polished card, not an error toast.)
- 401 → clearKey + redirect `/` (hook, already). Verify by manual test with bad key.
- [ ] Commit "feat: add-on upsell gate and auth reset"

### Task 10: README, deploy button, polish, ship

**Files:** `README.md`, `.env.example`, `LICENSE`

- [ ] README: what it is (screenshot placeholder), 1-click Deploy button (`https://vercel.com/new/clone?repository-url=https://github.com/zernio-dev/ads-dashboard&env=ZERNIO_API_KEY`... env optional so plain clone URL), local quickstart (`npm i && npm run dev`, paste key), self-host mode (`ZERNIO_API_KEY`), how it works (proxy diagram, privacy note), API endpoints used (table linking to Zernio docs), license.
- [ ] `.env.example` with `ZERNIO_API_KEY=` (optional) and `ZERNIO_API_BASE=` (optional override).
- [ ] `npm run test` + `npx tsc --noEmit` + `npm run lint` + `npm run build` all green (build allowed here: NOT the main repo, and needed before publishing).
- [ ] Create GitHub repo `zernio-dev/ads-dashboard` (private initially; owner flips public at launch), push main.
- [ ] Commit "docs: README with deploy button" then push.
