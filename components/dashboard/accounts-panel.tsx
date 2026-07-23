'use client';

import { Card, CardContent } from '@/components/ui/card';
import { PLATFORM_LABELS, type AdAccount } from '@/lib/zernio/types';

export function AccountsPanel({ accounts }: { accounts: AdAccount[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {accounts.map((a) => (
        <Card key={a._id}>
          <CardContent className="flex items-center gap-3 py-4">
            <span
              className={`size-2.5 shrink-0 rounded-full ${
                a.isActive === false
                  ? 'bg-red-500'
                  : 'bg-green-500'
              }`}
              title={a.isActive === false ? 'Needs reconnection' : 'Connected'}
            />
            <div className="min-w-0">
              <p className="truncate font-medium text-neutral-900 dark:text-white">
                {a.displayName || a.username || a._id}
              </p>
              <p className="text-sm text-neutral-500 dark:text-neutral-400">
                {PLATFORM_LABELS[a.platform] ?? a.platform}
                {a.username && a.displayName ? ` · ${a.username}` : ''}
              </p>
            </div>
            {a.profileUrl && (
              <a
                href={a.profileUrl}
                target="_blank"
                rel="noreferrer"
                className="ml-auto text-sm text-neutral-500 underline underline-offset-4 dark:text-neutral-400"
              >
                View
              </a>
            )}
          </CardContent>
        </Card>
      ))}
      {accounts.length === 0 && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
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
  );
}
