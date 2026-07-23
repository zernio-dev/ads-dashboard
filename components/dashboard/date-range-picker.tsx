'use client';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RANGE_PRESETS } from '@/lib/date-range';
import type { Bucket } from '@/lib/metrics';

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
        <SelectTrigger className="w-40">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {RANGE_PRESETS.map((p) => (
            <SelectItem key={p.value} value={p.value}>
              {p.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Tabs value={bucket} onValueChange={(v) => onBucketChange(v as Bucket)}>
        <TabsList>
          <TabsTrigger value="day">Day</TabsTrigger>
          <TabsTrigger value="week">Week</TabsTrigger>
          <TabsTrigger value="month">Month</TabsTrigger>
        </TabsList>
      </Tabs>
      <Button
        variant={compareOn ? 'default' : 'outline'}
        size="sm"
        onClick={() => onCompareChange(!compareOn)}
      >
        Compare previous period
      </Button>
    </div>
  );
}
