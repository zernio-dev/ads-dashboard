import { Loader2 } from 'lucide-react';

export function BackfillBanner() {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-300">
      <Loader2 className="size-4 animate-spin" />
      Zernio is syncing your ads history. This view will refresh automatically.
    </div>
  );
}
