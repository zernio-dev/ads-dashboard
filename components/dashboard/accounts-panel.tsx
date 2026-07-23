'use client';

import { PlatformIcon } from '@/components/platform-icon';
import type { AdAccount } from '@/lib/zernio/types';

export function AccountsPanel({ accounts }: { accounts: AdAccount[] }) {
  return (
    <div className="space-y-4">
      <span className="font-mono text-xs font-bold uppercase tracking-wide text-charcoal-muted">
        Connected accounts
      </span>
      <div className="flex flex-wrap gap-2">
        {accounts.map((a) => (
          <div
            key={a._id}
            className="flex items-center gap-2.5 rounded-xl border border-cream-muted bg-white px-3 py-2"
          >
            <PlatformIcon platform={a.platform} className="size-4" />
            <span className="text-sm font-medium text-charcoal">
              {a.displayName || a.username || a._id}
            </span>
            <span
              className={`size-2 shrink-0 rounded-full ${
                a.isActive === false ? 'bg-coral' : 'bg-emerald-500'
              }`}
              title={a.isActive === false ? 'Needs reconnection' : 'Connected'}
            />
            {a.isActive === false && (
              <a
                href="https://zernio.com/dashboard"
                target="_blank"
                rel="noreferrer"
                className="font-mono text-[11px] text-coral underline underline-offset-4"
              >
                reconnect
              </a>
            )}
          </div>
        ))}
        {accounts.length === 0 && (
          <p className="text-sm text-charcoal-muted">
            No ad accounts connected yet. Connect one in your{' '}
            <a
              href="https://zernio.com/dashboard"
              className="underline underline-offset-4"
              target="_blank"
              rel="noreferrer"
            >
              Zernio dashboard
            </a>
            .
          </p>
        )}
      </div>
    </div>
  );
}
