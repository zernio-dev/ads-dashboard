'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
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
    <main className="flex min-h-screen flex-1 flex-col bg-cream">
      <div className="mx-auto flex w-full max-w-[1080px] flex-1 flex-col items-center justify-center px-6 py-16">
        <div className="flex w-full max-w-xl flex-col items-center gap-5 text-center">
          <Image src="/icon.svg" alt="Zernio" width={48} height={48} priority className="rounded-xl" />
          <span className="font-mono text-sm font-bold text-coral">OPEN-SOURCE ADS DASHBOARD</span>
          <h1 className="text-[2.5rem] font-semibold leading-[1.08] tracking-[-0.035em] text-charcoal sm:text-[3.25rem]">
            All your ads.
            <br />
            One dashboard.
          </h1>
          <p className="mx-auto max-w-md text-base font-medium leading-6 text-charcoal-muted">
            Spend, performance, and campaigns across Meta, Google, TikTok, LinkedIn, Pinterest, X,
            and ChatGPT. Powered by the{' '}
            <a
              href="https://zernio.com/social-media-ads"
              target="_blank"
              rel="noreferrer"
              className="text-charcoal underline underline-offset-4"
            >
              Zernio API
            </a>
            .
          </p>

          <form
            className="mt-2 flex w-full max-w-md flex-col gap-2 sm:flex-row"
            onSubmit={(e) => {
              e.preventDefault();
              void connect();
            }}
          >
            <Input
              type="password"
              placeholder="Paste your Zernio API key"
              value={key}
              onChange={(e) => setKey(e.target.value)}
              autoFocus
              className="h-12 rounded-xl border-cream-muted bg-white px-4 text-base"
            />
            <Button
              type="submit"
              disabled={isConnecting || !key.trim()}
              className="h-12 rounded-xl bg-coral px-5 text-base font-medium text-white hover:bg-coral/90"
            >
              {isConnecting ? 'Connecting…' : 'Connect'}
            </Button>
          </form>
          {error && <p className="text-sm font-medium text-coral">{error}</p>}

          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono text-xs text-charcoal-muted">
            <span>Key stays in your browser</span>
            <span aria-hidden>·</span>
            <span>Read-only</span>
            <span aria-hidden>·</span>
            <a
              href="https://github.com/zernio-dev/ads-dashboard"
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-charcoal"
            >
              Read the code
            </a>
          </div>
        </div>
      </div>

      <footer className="pb-6 text-center font-mono text-xs text-charcoal-muted">
        Get an API key in your{' '}
        <a
          href="https://zernio.com/dashboard/api-keys"
          target="_blank"
          rel="noreferrer"
          className="underline underline-offset-4 hover:text-charcoal"
        >
          Zernio dashboard
        </a>
      </footer>
    </main>
  );
}
