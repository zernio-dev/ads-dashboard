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
    const res = await zernioGet<{ rows: unknown[] }>('v2/metrics/ad-accounts', { adAccountId: 'a1' });
    expect(res.data.rows).toEqual([]);
    expect(res.status).toBe(200);
    const url = (global.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(url).toBe('/api/zernio/v2/metrics/ad-accounts?adAccountId=a1');
  });

  it('drops undefined params', async () => {
    mockFetch(200, {});
    await zernioGet('v2/ad-accounts', { platform: 'facebook', cursor: undefined });
    const url = (global.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][0] as string;
    expect(url).toBe('/api/zernio/v2/ad-accounts?platform=facebook');
  });

  it('surfaces Retry-After on 202', async () => {
    mockFetch(202, { rows: [], backfillPending: true }, { 'retry-after': '45' });
    const res = await zernioGet('v2/metrics/ad-accounts', { adAccountId: 'a1' });
    expect(res.status).toBe(202);
    expect(res.retryAfterSeconds).toBe(45);
  });

  it('throws ZernioApiError with envelope code on failure', async () => {
    mockFetch(403, { error: { code: 'ads_access_required', message: 'Ads add-on required' } });
    await expect(zernioGet('v2/ad-accounts')).rejects.toMatchObject({
      status: 403,
      code: 'ads_access_required',
      message: 'Ads add-on required',
    });
    await expect(zernioGet('v2/ad-accounts')).rejects.toBeInstanceOf(ZernioApiError);
  });

  it('retries an ambiguous_account answer once with the first accepted connection', async () => {
    global.fetch = vi
      .fn()
      .mockImplementationOnce(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({ error: { code: 'ambiguous_account', message: 'Ambiguous', accepted: ['c1', 'c2'] } }),
            { status: 409 },
          ),
        ),
      )
      .mockImplementationOnce(() => Promise.resolve(new Response(JSON.stringify({ daily: [] }), { status: 200 }))) as unknown as typeof fetch;
    const res = await zernioGet<{ daily: unknown[] }>('v2/metrics/ad-accounts', { adAccountId: 'a1' });
    expect(res.data.daily).toEqual([]);
    const url = (global.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[1][0] as string;
    expect(url).toBe('/api/zernio/v2/metrics/ad-accounts?adAccountId=a1&connectionId=c1');
  });

  it('does not retry ambiguous_account when connectionId was already sent', async () => {
    mockFetch(409, { error: { code: 'ambiguous_account', message: 'Ambiguous', accepted: ['c1'] } });
    await expect(
      zernioGet('v2/metrics/ad-accounts', { adAccountId: 'a1', connectionId: 'c1' }),
    ).rejects.toMatchObject({ status: 409, code: 'ambiguous_account' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  it('falls back to a generic message on a non-JSON error body', async () => {
    global.fetch = vi
      .fn()
      .mockImplementation(() => Promise.resolve(new Response('gateway timeout', { status: 504 }))) as unknown as typeof fetch;
    await expect(zernioGet('v2/ad-accounts')).rejects.toMatchObject({ status: 504, code: 'http_504' });
  });

  it('passes an explicit key as the x-zernio-key header', async () => {
    mockFetch(200, {});
    await zernioGet('v2/accounts', undefined, { key: 'sk_test' });
    const init = (global.fetch as unknown as ReturnType<typeof vi.fn>).mock.calls[0][1] as RequestInit;
    expect((init.headers as Record<string, string>)['x-zernio-key']).toBe('sk_test');
  });
});
