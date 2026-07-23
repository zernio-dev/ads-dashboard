import type { AdStatus } from '@/lib/zernio/types';

const STATUS_STYLES: Record<AdStatus, string> = {
  active: 'bg-emerald-50 text-emerald-700',
  paused: 'bg-amber-50 text-amber-700',
  pending_review: 'bg-cream text-charcoal-muted',
  rejected: 'bg-coral/10 text-coral',
  error: 'bg-coral/10 text-coral',
  completed: 'bg-cream text-charcoal-muted',
  cancelled: 'bg-cream text-charcoal-muted',
};

const STATUS_LABELS: Record<AdStatus, string> = {
  active: 'active',
  paused: 'paused',
  pending_review: 'in review',
  rejected: 'rejected',
  error: 'error',
  completed: 'completed',
  cancelled: 'cancelled',
};

export function StatusBadge({ status }: { status?: AdStatus }) {
  if (!status) return null;
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-sm px-1.5 py-0.5 font-mono text-[11px] font-medium ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
