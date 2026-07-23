'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PLATFORM_LABELS, type AdAccount } from '@/lib/zernio/types';

export function accountLabel(account: AdAccount): string {
  const platform = PLATFORM_LABELS[account.platform] ?? account.platform;
  const name = account.displayName || account.username || account._id;
  return `${platform} · ${name}`;
}

export function AccountPicker({
  accounts,
  value,
  onChange,
}: {
  accounts: AdAccount[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  return (
    <Select value={value ?? undefined} onValueChange={onChange}>
      <SelectTrigger className="w-56 rounded-xl border-cream-muted bg-white font-mono text-xs">
        <SelectValue placeholder="Select ad account" />
      </SelectTrigger>
      <SelectContent>
        {accounts.map((a) => (
          <SelectItem key={a._id} value={a._id}>
            {accountLabel(a)}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
