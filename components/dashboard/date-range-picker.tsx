'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { RANGE_PRESETS } from '@/lib/date-range';
import type { Bucket } from '@/lib/metrics';

const BUCKETS: { value: Bucket; label: string }[] = [
  { value: 'day', label: 'D' },
  { value: 'week', label: 'W' },
  { value: 'month', label: 'M' },
];

export function DateRangePicker({
  preset,
  onPresetChange,
  bucket,
  onBucketChange,
  compareOn,
  onCompareChange,
}: {
  preset: string;
  onPresetChange: (v: string) => void;
  bucket: Bucket;
  onBucketChange: (b: Bucket) => void;
  compareOn: boolean;
  onCompareChange: (v: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Select value={preset} onValueChange={onPresetChange}>
        <SelectTrigger className="w-36 rounded-xl border-cream-muted bg-white font-mono text-xs" size="sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RANGE_PRESETS.map((p) => (
            <SelectItem key={p.value} value={p.value} className="font-mono text-xs">
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <div className="flex overflow-hidden rounded-xl border border-cream-muted bg-white">
        {BUCKETS.map((b) => (
          <button
            key={b.value}
            type="button"
            onClick={() => onBucketChange(b.value)}
            className={`px-3 py-1.5 font-mono text-xs transition-colors ${
              bucket === b.value
                ? 'bg-charcoal text-white'
                : 'text-charcoal-muted hover:bg-cream'
            }`}
            aria-pressed={bucket === b.value}
          >
            {b.label}
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={() => onCompareChange(!compareOn)}
        aria-pressed={compareOn}
        className={`rounded-xl border px-3 py-1.5 font-mono text-xs transition-colors ${
          compareOn
            ? 'border-coral bg-coral/10 text-coral'
            : 'border-cream-muted bg-white text-charcoal-muted hover:bg-cream'
        }`}
      >
        vs previous
      </button>
    </div>
  );
}
