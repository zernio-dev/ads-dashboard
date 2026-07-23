import { Badge } from '@/components/ui/badge';
import type { AdStatus } from '@/lib/zernio/types';

const STATUS_STYLES: Record<AdStatus, string> = {
  active:
    'bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300 border-transparent',
  paused:
    'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border-transparent',
  pending_review:
    'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-transparent',
  rejected: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-transparent',
  error: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 border-transparent',
  completed:
    'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 border-transparent',
  cancelled:
    'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300 border-transparent',
};

const STATUS_LABELS: Record<AdStatus, string> = {
  active: 'Active',
  paused: 'Paused',
  pending_review: 'In review',
  rejected: 'Rejected',
  error: 'Error',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

export function StatusBadge({ status }: { status?: AdStatus }) {
  if (!status) return null;
  return <Badge className={STATUS_STYLES[status]}>{STATUS_LABELS[status]}</Badge>;
}
