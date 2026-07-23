import { afterEach, describe, expect, it, vi } from 'vitest';
import { zernioGet, ZernioApiError } from './client';

const mockFetch = (status: number, body: unknown, headers: Record<string, string> = {}) => {
  global.fetch = vi
    .fn()
    .mockImplementation(() =>
      Promise.resolve(new Response(JSON.stringify(body), { status, headers })),
    ) as unknown as typeof fetch;
};

afterEach(() => vi.restoreAllMocks());

describe('zernioGet', () => {
  it('returns parsed data and status', async () => {
    mockFetch(200, { rows: [] });
    const res = await zernioGet<{ rows: unknown[] }>('v1/ads/timeline', { accountId: 'a1' });
    expect(res.data.rows).toEqual([]);
    expect(res.status).toBe(200);
    const url = (global.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(url).toBe('/api/zernio/v1/ads/timeline?accountId=a1');
  });

  it('drops undefined params', async () => {
    mockFetch(200, {});
    await zernioGet('v1/ads/tree', { accountId: 'a1', platform: undefined });
    const url = (global.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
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
    await expect(zernioGet('v1/ads/tree')).rejects.toMatchObject({
      status: 403,
      code: 'ads_access_required',
      message: 'Ads add-on required',
    });
    await expect(zernioGet('v1/ads/tree')).rejects.toBeInstanceOf(ZernioApiError);
  });

  it('falls back to a generic message on a non-JSON error body', async () => {
    global.fetch = vi
      .fn()
      .mockImplementation(() => Promise.resolve(new Response('gateway timeout', { status: 504 }))) as unknown as typeof fetch;
    await expect(zernioGet('v1/ads')).rejects.toMatchObject({ status: 504, code: 'http_504' });
  });

  it('passes an explicit key as the x-zernio-key header', async () => {
    mockFetch(200, {});
    await zernioGet('v1/accounts', undefined, { key: 'sk_test' });
    const init = (global.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)['x-zernio-key']).toBe('sk_test');
  });
});
