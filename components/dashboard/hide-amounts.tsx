'use client';

/**
 * Privacy toggle for screen sharing (same pattern as the internal Zernio
 * dashboards): the eye button sets `.amounts-hidden` on <body>, which blurs
 * every metric figure (all values render with `tabular-nums`) plus chart
 * Y-axis values and tooltips. On body, not the page root, so the portaled
 * drawers are covered too. Hover any value to peek. Persisted per browser.
 */

import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const KEY = 'zernio-hide-amounts';

function read(): boolean {
  return window.localStorage.getItem(KEY) === '1';
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener('storage', onChange);
  window.addEventListener(KEY, onChange);
  return () => {
    window.removeEventListener('storage', onChange);
    window.removeEventListener(KEY, onChange);
  };
}

/** Read-only: current hide state (for components that adapt, e.g. charts). */
export function useHideAmounts(): boolean {
  return useSyncExternalStore(subscribe, read, () => false);
}

export function HideAmountsToggle() {
  const hidden = useHideAmounts();
  // The body class lives here (single owner) so chart consumers of
  // useHideAmounts can mount/unmount without tearing it down.
  useEffect(() => {
    document.body.classList.toggle('amounts-hidden', hidden);
    return () => document.body.classList.remove('amounts-hidden');
  }, [hidden]);
  const toggle = useCallback(() => {
    window.localStorage.setItem(KEY, read() ? '0' : '1');
    window.dispatchEvent(new Event(KEY));
  }, []);

  return (
    <button
      type="button"
      onClick={toggle}
      title={hidden ? 'Show amounts' : 'Hide amounts for screen sharing'}
      aria-label={hidden ? 'Show amounts' : 'Hide amounts'}
      aria-pressed={hidden}
      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs transition-colors ${
        hidden
          ? 'border-coral bg-coral/10 text-coral'
          : 'border-cream-muted bg-white text-charcoal-muted hover:bg-cream'
      }`}
    >
      {hidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      <span className="hidden sm:inline">{hidden ? 'hidden' : 'hide'}</span>
    </button>
  );
}
