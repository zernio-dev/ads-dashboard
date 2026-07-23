'use client';

import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import { LogOut, Moon, Sun } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { clearStoredKey, getStoredKey } from '@/lib/zernio/key-store';

export function DashboardHeader({ children }: { children?: React.ReactNode }) {
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const hasBrowserKey = typeof window !== 'undefined' && !!getStoredKey();

  return (
    <header className="border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-900">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
        <div className="mr-auto flex items-center gap-2">
          <span className="text-lg font-semibold text-neutral-900 dark:text-white">
            Ads Dashboard
          </span>
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs text-neutral-500 dark:bg-neutral-800 dark:text-neutral-400">
            powered by Zernio
          </span>
        </div>
        {children}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Toggle theme"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
        >
          <Sun className="size-4 dark:hidden" />
          <Moon className="hidden size-4 dark:block" />
        </Button>
        {hasBrowserKey && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              clearStoredKey();
              router.push('/');
            }}
          >
            <LogOut className="size-4" />
            Disconnect
          </Button>
        )}
      </div>
    </header>
  );
}
