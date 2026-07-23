'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PlatformIcon } from '@/components/platform-icon';
import type { AdAccount } from '@/lib/zernio/types';

export const ALL_ACCOUNTS = 'all';

export function AccountPicker({
  accounts,
  value,
  onChange,
}: {
  accounts: AdAccount[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-56 rounded-xl border-cream-muted bg-white font-mono text-xs">
        <SelectValue placeholder="Select ad account" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ALL_ACCOUNTS} className="font-mono text-xs">
          <span className="flex -space-x-0.5">
            {accounts.slice(0, 4).map((a) => (
              <PlatformIcon key={a._id} platform={a.platform} className="size-3.5" />
            ))}
          </span>
          All accounts
        </SelectItem>
        {accounts.map((a) => (
          <SelectItem key={a._id} value={a._id} className="font-mono text-xs">
            <PlatformIcon platform={a.platform} className="size-3.5" />
            {a.displayName || a.username || a._id}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
