# Ads Dashboard

The open-source ads reporting dashboard for the [Zernio API](https://zernio.com/social-media-ads). Paste your API key and see spend, performance, campaigns, and creatives across every ad platform you run through Zernio (Meta, Google, TikTok, LinkedIn, Pinterest, X, ChatGPT).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fzernio-dev%2Fads-dashboard)

![Zernio Ads Dashboard](assets/screenshot.png)

## What you get

- **Overview**: spend, impressions, clicks, conversions, CTR, CPC, CPM, and ROAS for any date range, with a previous-period comparison.
- **Trends**: daily, weekly, or monthly time series for any metric.
- **Campaigns**: sortable campaign table with drill-down into ad sets and individual ads.
- **Ad detail**: per-ad metrics (including video funnel), creative, and the platform's own ad preview.
- **Accounts**: connection health for every ad account.

## Quickstart

```bash
git clone https://github.com/zernio-dev/ads-dashboard
cd ads-dashboard
npm install
npm run dev
```

Open http://localhost:3000 and paste your Zernio API key. You can create one in your Zernio settings.

### Self-host mode

Set the key in the environment instead and the connect screen is skipped:

```bash
cp .env.example .env.local
# put your key in ZERNIO_API_KEY
```

## How it works

There is no database and no server-side state. The browser stores your API key in `localStorage` and sends it with each request to a small proxy route in this app, which forwards the call to the Zernio API:

```
Browser (key in localStorage)
   -> GET /api/zernio/v2/...   (key in x-zernio-key header)
      -> https://api.zernio.com/v2/...   (key as Bearer token)
```

The proxy ([app/api/zernio/[...path]/route.ts](app/api/zernio/%5B...path%5D/route.ts)) is deliberately restrictive:

- **GET only.** The dashboard reads data; it can never modify your campaigns.
- **Allowlisted paths only**: the six v2 reads listed below. Nothing else is forwarded.
- **Stateless.** The key is never logged or persisted server-side.

## API endpoints used

| Endpoint | Used for |
|----------|----------|
| `GET /v2/accounts` | API key check |
| `GET /v2/ad-accounts` | Account picker, ad account list |
| `GET /v2/metrics/ad-accounts` | Overview totals and trend chart |
| `GET /v2/ad-accounts/{adAccountId}/campaigns` | Campaign > ad set > ad table |
| `GET /v2/ads/{adId}` | Ad detail |
| `GET /v2/ads/{adId}/previews` | Platform ad preview (Meta) |

See the [Zernio API docs](https://zernio.com/docs) for the full Ads API.

## Environment variables

All optional:

| Variable | Purpose |
|----------|---------|
| `ZERNIO_API_KEY` | Self-host mode: use this key for all requests and skip the connect screen |
| `ZERNIO_API_BASE` | Override the API base URL (default `https://api.zernio.com`, paths start with `/v2`). An old value of `https://zernio.com/api` no longer works: change it or remove it. |

## Development

```bash
npm run dev    # start the dev server
npm test       # run unit tests (vitest)
npm run lint   # eslint
npm run build  # production build
```

## License

[MIT](LICENSE)

<p align="center">
  <a href="https://zernio.com">
    <img src="https://zernio.com/brand/powered-by-zernio.svg" alt="Powered by Zernio" width="180">
  </a>
</p>
