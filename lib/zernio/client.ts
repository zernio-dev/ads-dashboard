import { getStoredKey } from './key-store';

export class ZernioApiError extends Error {
  status: number;
  code: string;

  constructor({ status, code, message }: { status: number; code: string; message: string }) {
    super(message);
    this.name = 'ZernioApiError';
    this.status = status;
    this.code = code;
  }
}

export interface ZernioResult<T> {
  data: T;
  status: number;
  retryAfterSeconds: number | null;
}

type Params = Record<string, string | number | undefined>;

/**
 * GET a Zernio API path through the app's stateless proxy. Throws
 * ZernioApiError on any non-2xx response; a 202 (history backfill in
 * progress) resolves normally — check `status` and `retryAfterSeconds`.
 */
export async function zernioGet<T>(
  path: string,
  params?: Params,
  opts?: { key?: string },
): Promise<ZernioResult<T>> {
  const search = new URLSearchParams();
  for (const [name, value] of Object.entries(params ?? {})) {
    if (value !== undefined) search.set(name, String(value));
  }
  const qs = search.size > 0 ? `?${search.toString()}` : '';

  const key = opts?.key ?? getStoredKey();
  const headers: Record<string, string> = {};
  if (key) headers['x-zernio-key'] = key;

  const res = await fetch(`/api/zernio/${path}${qs}`, { headers, cache: 'no-store' });

  if (!res.ok && res.status !== 202) {
    let code = `http_${res.status}`;
    let message = `Request failed with status ${res.status}`;
    try {
      const body = (await res.json()) as {
        error?: { code?: string; message?: string; accepted?: string[] };
      };
      if (body.error?.code) code = body.error.code;
      if (body.error?.message) message = body.error.message;
      const connectionId = body.error?.accepted?.[0];
      if (code === 'ambiguous_account' && connectionId && params?.connectionId === undefined) {
        return zernioGet<T>(path, { ...params, connectionId }, opts);
      }
    } catch {
      // non-JSON error body; keep the generic message
    }
    throw new ZernioApiError({ status: res.status, code, message });
  }

  const retryAfter = res.headers.get('retry-after');
  return {
    data: (await res.json()) as T,
    status: res.status,
    retryAfterSeconds: retryAfter ? Number(retryAfter) : null,
  };
}
