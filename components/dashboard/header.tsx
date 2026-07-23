'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { HideAmountsToggle } from '@/components/dashboard/hide-amounts';
import { clearStoredKey, getStoredKey } from '@/lib/zernio/key-store';

export function DashboardHeader({ children }: { children?: React.ReactNode }) {
  const router = useRouter();
  const hasBrowserKey = typeof window !== 'undefined' && !!getStoredKey();

  return (
    <header className="mx-auto flex w-full max-w-[1080px] flex-wrap items-center gap-3 px-6 py-5 lg:px-8">
      <span className="font-mono text-sm font-bold tracking-tight text-charcoal">
        ads dashboard
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-2">
        <HideAmountsToggle />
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
