'use client';

import { useCallback, useEffect, useState } from 'react';
import { zernioGet, ZernioApiError, type ZernioResult } from './client';
import { clearStoredKey } from './key-store';
import { mapWithConcurrency } from '../map-with-concurrency';

const DEFAULT_BACKFILL_RETRY_S = 30;
const MAX_PARALLEL_REQUESTS = 4;

function isBackfillPending(res: ZernioResult<unknown>): boolean {
  const meta = (res.data as { meta?: { backfillPending?: boolean } } | null)?.meta;
  return res.status === 202 || meta?.backfillPending === true;
}

interface Settled<T> {
  key: string;
  data: T | null;
  error: ZernioApiError | null;
  isBackfilling: boolean;
}

/**
 * Fetch a Zernio path through the proxy. Pass `path: null` to disable.
 * Handles the API's 202 backfill-pending contract by polling until the
 * response settles at 200, and resets to the connect screen on 401.
 * While a new request is in flight the previous data is kept (no flicker);
 * `isLoading` is true only before the first result for the current request.
 */
export function useZernioQuery<T>(
  path: string | null,
  params?: Record<string, string | number | undefined>,
): {
  data: T | null;
  error: ZernioApiError | null;
  isLoading: boolean;
  isBackfilling: boolean;
  refetch: () => void;
} {
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  const [tick, setTick] = useState(0);

  const paramsKey = JSON.stringify(params ?? {});
  const requestKey = path === null ? null : `${path}?${paramsKey}#${tick}`;

  useEffect(() => {
    if (requestKey === null || path === null) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    zernioGet<T>(path, JSON.parse(paramsKey))
      .then((res) => {
        if (cancelled) return;
        const backfilling = isBackfillPending(res);
        setSettled({ key: requestKey, data: res.data, error: null, isBackfilling: backfilling });
        if (backfilling) {
          const delayS = res.retryAfterSeconds ?? DEFAULT_BACKFILL_RETRY_S;
          timer = setTimeout(() => setTick((t) => t + 1), delayS * 1000);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ZernioApiError && err.status === 401) {
          clearStoredKey();
          window.location.assign('/');
          return;
        }
        const apiError =
          err instanceof ZernioApiError
            ? err
            : new ZernioApiError({ status: 0, code: 'network_error', message: 'Network error' });
        setSettled({ key: requestKey, data: null, error: apiError, isBackfilling: false });
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [requestKey, path, paramsKey]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  if (requestKey === null) {
    return { data: null, error: null, isLoading: false, isBackfilling: false, refetch };
  }

  const isCurrent = settled?.key === requestKey;
  return {
    data: settled?.data ?? null,
    error: isCurrent ? (settled?.error ?? null) : null,
    isLoading: !isCurrent && (settled?.data ?? null) === null,
    isBackfilling: isCurrent ? (settled?.isBackfilling ?? false) : false,
    refetch,
  };
}

export interface ZernioRequest {
  path: string;
  params?: Record<string, string | number | undefined>;
}

/**
 * Fan-out variant of useZernioQuery for the unified all-accounts view: runs
 * the requests at most four at a time and settles once all resolve. Same 202-backfill
 * polling (any pending → poll) and 401 reset semantics. `data` preserves
 * request order.
 */
export function useZernioQueries<T>(requests: ZernioRequest[] | null): {
  data: T[] | null;
  error: ZernioApiError | null;
  isLoading: boolean;
  isBackfilling: boolean;
  refetch: () => void;
} {
  const [settled, setSettled] = useState<Settled<T[]> | null>(null);
  const [tick, setTick] = useState(0);

  const requestsKey = requests === null ? null : JSON.stringify(requests);
  const requestKey = requestsKey === null ? null : `${requestsKey}#${tick}`;

  useEffect(() => {
    if (requestKey === null || requestsKey === null) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const parsed = JSON.parse(requestsKey) as ZernioRequest[];

    mapWithConcurrency({
      items: parsed,
      limit: MAX_PARALLEL_REQUESTS,
      run: (r) => zernioGet<T>(r.path, r.params),
    })
      .then((results) => {
        if (cancelled) return;
        const backfilling = results.some(isBackfillPending);
        setSettled({
          key: requestKey,
          data: results.map((r) => r.data),
          error: null,
          isBackfilling: backfilling,
        });
        if (backfilling) {
          const delayS = Math.min(
            ...results.map((r) => r.retryAfterSeconds ?? DEFAULT_BACKFILL_RETRY_S),
          );
          timer = setTimeout(() => setTick((t) => t + 1), delayS * 1000);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (err instanceof ZernioApiError && err.status === 401) {
          clearStoredKey();
          window.location.assign('/');
          return;
        }
        const apiError =
          err instanceof ZernioApiError
            ? err
            : new ZernioApiError({ status: 0, code: 'network_error', message: 'Network error' });
        setSettled({ key: requestKey, data: null, error: apiError, isBackfilling: false });
      });

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [requestKey, requestsKey]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  if (requestKey === null) {
    return { data: null, error: null, isLoading: false, isBackfilling: false, refetch };
  }

  const isCurrent = settled?.key === requestKey;
  return {
    data: settled?.data ?? null,
    error: isCurrent ? (settled?.error ?? null) : null,
    isLoading: !isCurrent && (settled?.data ?? null) === null,
    isBackfilling: isCurrent ? (settled?.isBackfilling ?? false) : false,
    refetch,
  };
}
