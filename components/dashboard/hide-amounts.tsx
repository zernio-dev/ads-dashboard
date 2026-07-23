'use client';

/**
 * Privacy toggle for screen sharing (same pattern as the internal Zernio
 * dashboards): the eye button sets `.amounts-hidden` on <body>, which blurs
 * every metric figure (all values render with `tabular-nums`) plus chart
 * Y-axis values and tooltips. On body, not the page root, so the portaled
 * drawers are covered too. Hover any value to peek. Persisted per browser.
 */

import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

const KEY = 'zernio-hide-amounts';

function read(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(KEY) === '1';
}

export function useHideAmounts(): boolean {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    setHidden(read());
    const sync = () => setHidden(read());
    window.addEventListener('storage', sync);
    window.addEventListener(KEY, sync);
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener(KEY, sync);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle('amounts-hidden', hidden);
    return () => document.body.classList.remove('amounts-hidden');
  }, [hidden]);
  return hidden;
}

export function HideAmountsToggle() {
  const hidden = useHideAmounts();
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
