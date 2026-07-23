import { Loader2 } from 'lucide-react';

export function BackfillBanner() {
  return (
    <div className="flex items-center gap-2 border-t border-cream-muted bg-cream px-6 py-3 font-mono text-xs text-charcoal-muted sm:px-10">
      <Loader2 className="size-3.5 animate-spin text-coral" />
      Syncing your ads history. This view refreshes automatically.
    </div>
  );
}
