'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { clearStoredKey, getStoredKey } from '@/lib/zernio/key-store';

export function DashboardHeader({ children }: { children?: React.ReactNode }) {
  const router = useRouter();
  const hasBrowserKey = typeof window !== 'undefined' && !!getStoredKey();

  return (
    <header className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center gap-3 px-6 py-5 lg:px-8">
      <a href="https://zernio.com" target="_blank" rel="noreferrer" className="flex items-center gap-2.5">
        <Image src="/mark-primary.svg" alt="Zernio" width={22} height={22} />
        <span className="font-mono text-sm font-bold tracking-tight text-charcoal">
          ads dashboard
        </span>
      </a>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        {children}
        {hasBrowserKey && (
          <Button
            variant="ghost"
            size="sm"
            className="font-mono text-xs text-charcoal-muted hover:text-charcoal"
            onClick={() => {
              clearStoredKey();
              router.push('/');
            }}
          >
            disconnect
          </Button>
        )}
      </div>
    </header>
  );
}
