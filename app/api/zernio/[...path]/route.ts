import { NextRequest, NextResponse } from 'next/server';
import { resolveUpstreamPath } from '@/lib/proxy-allowlist';
import pkg from '@/package.json';

const API_BASE = process.env.ZERNIO_API_BASE || 'https://api.zernio.com';
const USER_AGENT = `ads-dashboard/${pkg.version}`;

// API keys are single-line tokens; anything else would throw inside fetch's
// header validation (or worse, attempt header injection).
const KEY_RE = /^[\x21-\x7e]{1,512}$/;

// Stateless pass-through to the Zernio API. The key comes from the browser
// per-request (x-zernio-key) or from env in self-host mode; it is never
// stored or logged here.
export async function GET(
  req: NextRequest,
  segmentData: { params: Promise<{ path: string[] }> },
) {
  const params = await segmentData.params;
  const upstreamPath = resolveUpstreamPath(params.path);
  if (!upstreamPath) {
    return NextResponse.json(
      { error: { code: 'not_found', message: 'Path not allowed' } },
      { status: 404 },
    );
  }

  const key = req.headers.get('x-zernio-key') || process.env.ZERNIO_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: { code: 'unauthorized', message: 'No API key provided' } },
      { status: 401 },
    );
  }
  if (!KEY_RE.test(key)) {
    return NextResponse.json(
      { error: { code: 'unauthorized', message: 'Malformed API key' } },
      { status: 401 },
    );
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/${upstreamPath}${req.nextUrl.search}`, {
      headers: { Authorization: `Bearer ${key}`, 'User-Agent': USER_AGENT },
      cache: 'no-store',
    });
  } catch {
    return NextResponse.json(
      { error: { code: 'upstream_unreachable', message: 'Could not reach the Zernio API' } },
      { status: 502 },
    );
  }

  const body = await upstream.text();
  const headers = new Headers({
    'content-type': upstream.headers.get('content-type') || 'application/json',
  });
  const retryAfter = upstream.headers.get('retry-after');
  if (retryAfter) headers.set('retry-after', retryAfter);
  return new NextResponse(body, { status: upstream.status, headers });
}
