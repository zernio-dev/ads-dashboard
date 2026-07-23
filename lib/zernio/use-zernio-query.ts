'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { zernioGet, ZernioApiError } from './client';
import { clearStoredKey } from './key-store';

const DEFAULT_BACKFILL_RETRY_S = 30;

interface QueryState<T> {
  data: T | null;
  error: ZernioApiError | null;
  isLoading: boolean;
  isBackfilling: boolean;
}

/**
 * Fetch a Zernio path through the proxy. Pass `path: null` to disable.
 * Handles the API's 202 backfill-pending contract by polling until the
 * response settles at 200, and resets to the connect screen on 401.
 */
export function useZernioQuery<T>(
  path: string | null,
  params?: Record<string, string | number | undefined>,
): QueryState<T> & { refetch: () => void } {
  const [state, setState] = useState<QueryState<T>>({
    data: null,
    error: null,
    isLoading: path !== null,
    isBackfilling: false,
  });
  const [tick, setTick] = useState(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const paramsKey = JSON.stringify(params ?? {});

  useEffect(() => {
    if (path === null) {
      setState({ data: null, error: null, isLoading: false, isBackfilling: false });
      return;
    }
    let cancelled = false;
    setState((s) => ({ ...s, isLoading: s.data === null, error: null }));

    zernioGet<T>(path, JSON.parse(paramsKey))
      .then((res) => {
        if (cancelled) return;
        const backfilling =
          res.status === 202 ||
          (typeof res.data === 'object' &&
            res.data !== null &&
            (res.data as { backfillPending?: boolean }).backfillPending === true);
        setState({ data: res.data, error: null, isLoading: false, isBackfilling: backfilling });
        if (backfilling) {
          const delayS = res.retryAfterSeconds ?? DEFAULT_BACKFILL_RETRY_S;
          timerRef.current = setTimeout(() => setTick((t) => t + 1), delayS * 1000);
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
        setState({ data: null, error: apiError, isLoading: false, isBackfilling: false });
      });

    return () => {
      cancelled = true;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [path, paramsKey, tick]);

  const refetch = useCallback(() => setTick((t) => t + 1), []);

  return { ...state, refetch };
}
