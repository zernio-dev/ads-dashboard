'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { zernioGet, ZernioApiError } from '@/lib/zernio/client';
import { setStoredKey } from '@/lib/zernio/key-store';
import type { AccountsResponse } from '@/lib/zernio/types';

export function ConnectCard() {
  const router = useRouter();
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);

  async function connect() {
    if (!key.trim()) return;
    setIsConnecting(true);
    setError(null);
    try {
      await zernioGet<AccountsResponse>('v1/accounts', undefined, { key: key.trim() });
      setStoredKey(key.trim());
      router.push('/dashboard');
    } catch (err) {
      if (err instanceof ZernioApiError && err.status === 401) {
        setError('That key did not work. Check it in your Zernio dashboard and try again.');
      } else if (err instanceof ZernioApiError) {
        setError(err.message);
      } else {
        setError('Could not reach the API. Check your connection and try again.');
      }
    } finally {
      setIsConnecting(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-50 p-4 dark:bg-neutral-950">
      <div className="w-full max-w-md space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-semibold tracking-tight text-neutral-900 dark:text-white">
            Ads Dashboard
          </h1>
          <p className="text-neutral-600 dark:text-neutral-400">
            The open-source ads reporting dashboard for the{' '}
            <a
              href="https://zernio.com"
              className="font-medium underline underline-offset-4"
              target="_blank"
              rel="noreferrer"
            >
              Zernio API
            </a>
            . Spend, performance, and campaigns across every platform you run ads on.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Connect your account</CardTitle>
            <CardDescription>
              Paste your Zernio API key. You can create one in your{' '}
              <a
                href="https://zernio.com/dashboard/settings"
                className="underline underline-offset-4"
                target="_blank"
                rel="noreferrer"
              >
                Zernio settings
              </a>
              .
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void connect();
              }}
            >
              <Input
                type="password"
                placeholder="Your API key"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                autoFocus
              />
              <Button type="submit" disabled={isConnecting || !key.trim()}>
                {isConnecting ? 'Connecting…' : 'Connect'}
              </Button>
            </form>
            {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          </CardContent>
        </Card>

        <p className="text-center text-xs text-neutral-500 dark:text-neutral-400">
          Your key is stored in your browser only and sent to Zernio through a stateless proxy.{' '}
          <a
            href="https://github.com/zernio-dev/ads-dashboard"
            className="underline underline-offset-4"
            target="_blank"
            rel="noreferrer"
          >
            Read the code
          </a>
          .
        </p>
      </div>
    </main>
  );
}
