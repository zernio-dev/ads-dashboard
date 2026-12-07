'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ConnectCard } from '@/components/connect-card';
import { zernioGet } from '@/lib/zernio/client';
import { getStoredKey } from '@/lib/zernio/key-store';

export default function Home() {
  const router = useRouter();
  const [showConnect, setShowConnect] = useState(false);

  // A stored key or a server-side ZERNIO_API_KEY (self-host mode) both make
  // this probe succeed, in which case the connect screen is skipped entirely.
  useEffect(() => {
    let cancelled = false;
    const probe = async () => {
      try {
        await zernioGet('v2/accounts', { limit: 1 }, { key: getStoredKey() ?? undefined });
        if (!cancelled) router.replace('/dashboard');
      } catch {
        if (!cancelled) setShowConnect(true);
      }
    };
    void probe();
    return () => {
      cancelled = true;
    };
  }, [router]);

  if (!showConnect) {
    return (
      <main className="flex min-h-screen flex-1 items-center justify-center bg-cream">
        <Image src="/icon.svg" alt="" width={40} height={40} className="animate-pulse rounded-xl" />
      </main>
    );
  }
  return <ConnectCard />;
}
