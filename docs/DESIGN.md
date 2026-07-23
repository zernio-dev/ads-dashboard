# Open-Source Ads Dashboard (zernio-dev/ads-dashboard)

**Date:** 2026-07-23
**Status:** Approved design, pre-implementation
**Lives in:** new public repo `zernio-dev/ads-dashboard` (this doc is committed to the main API repo because the new repo does not exist yet; copy it into the new repo's `docs/` on scaffold)

## Goal

A marketing/DX showcase: an open-source version of the internal ads.zernio.com dashboard. Any Zernio customer pastes their API key and sees their ads data (all platforms the Ads API syncs) in a polished dashboard. Doubles as living documentation of the `/v1/ads/*` API and a reason for developers to sign up. Optimized for zero-friction demo and easy extension, not product depth.

Two run modes:

1. **Hosted** instance (Vercel, e.g. `ads-dashboard.vercel.app`, later a Zernio subdomain) where anyone pastes a key.
2. **Self-hosted**: clone, set `ZERNIO_API_KEY` in `.env`, run. Plus a "Deploy to Vercel" button.

## Stack

Next.js (App Router) + TypeScript + Tailwind v4 + shadcn/ui + Recharts. No database. MIT license.

## Architecture

### API key handling

- Key is pasted on the connect screen and stored in `localStorage` only.
- A client wrapper `zernioFetch` attaches it as `x-zernio-key` on every request to the app's own proxy.
- The key is never persisted or logged server-side. This is the README's trust story: "your key never leaves your browser except to call Zernio through a stateless proxy."

### Stateless proxy

One catch-all route `app/api/zernio/[...path]/route.ts`:

- Forwards to `https://zernio.com/api/v1/<path>` with `Authorization: Bearer <key>` (key from `x-zernio-key` header, falling back to `ZERNIO_API_KEY` env for self-host mode).
- **Hard allowlist: GET only, `/v1/ads/*` paths only.** The dashboard is read-only; this prevents the hosted instance being abused as a general relay or used to mutate campaigns.
- Streams the upstream JSON and status code back verbatim (including 202 backfill-pending).
- `NEXT_PUBLIC_ZERNIO_API_BASE` env overrides the API base (staging/local).

### Self-host mode

If `ZERNIO_API_KEY` is set, the proxy uses it and the connect screen redirects straight to the dashboard.

## Pages & data flow

### Connect screen (`/`)

- Paste key → validated live via `GET /v1/ads/accounts` through the proxy → on success, store key, go to `/dashboard`.
- Links to Zernio docs for getting an API key and enabling the Ads add-on.

### Dashboard (`/dashboard`)

- **Account picker** fed by `GET /v1/ads/accounts`.
- **Date-range picker** with optional compare window.
- **Overview cards** per platform: spend, impressions, clicks, conversions, ROAS, CTR, CPC, CPM.
- **Trend chart** (Recharts): both cards and chart come from `GET /v1/ads/timeline` (daily rows; bucketed to day/week/month client-side; compare window = a second timeline call).

### Campaigns

- `GET /v1/ads/tree` renders a sortable campaign table (status badges + metrics).
- Row click opens a drill-down sheet: ad sets → ads within the campaign, each with metrics.

### Ad detail

- Clicking an ad shows its insights, creative preview (ad previews endpoint), status, and a link to the ad on its platform.

### Accounts panel

- Connected ad accounts, platform, sync freshness from `/v1/ads/accounts`.

## Error & edge handling

- **401/403** → clear stored key, return to connect screen with a message.
- **Ads add-on not enabled** (feature-not-available) → dedicated screen explaining the add-on with a link to enable it. This is the funnel moment; design it well.
- **202 backfill-pending** (timeline can trigger on-demand history backfill) → "Zernio is syncing your ads history" state, poll until data lands.
- **429** → toast with retry.

## Testing

Kept light (showcase, not product): Vitest on the proxy allowlist and on bucketing/aggregation utils. No e2e suite in v1.

## Explicitly out of scope

- MRR/signup attribution and spend-vs-target progress (they join against Zernio's private billing data and do not translate).
- Write operations of any kind (pause/edit campaigns).
- Accounts, teams, server-side key storage, caching DB.
- Porting internal `app/admin/ads/` components; the OSS app is built fresh on shadcn/Recharts.
