export function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function daysAgoYmd(n: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return ymd(d);
}

export interface DateWindow {
  from: string;
  to: string;
}

/** The window of equal length immediately before [from, to]. */
export function prevWindow({ from, to }: DateWindow): DateWindow {
  const f = new Date(`${from}T00:00:00Z`);
  const t = new Date(`${to}T00:00:00Z`);
  const days = Math.round((t.getTime() - f.getTime()) / 86_400_000) + 1;
  const prevTo = new Date(f);
  prevTo.setUTCDate(prevTo.getUTCDate() - 1);
  const prevFrom = new Date(prevTo);
  prevFrom.setUTCDate(prevFrom.getUTCDate() - (days - 1));
  return { from: ymd(prevFrom), to: ymd(prevTo) };
}

export const RANGE_PRESETS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
] as const;

export function presetWindow(preset: string): DateWindow {
  const days = Number(preset) || 30;
  return { from: daysAgoYmd(days - 1), to: daysAgoYmd(0) };
}
