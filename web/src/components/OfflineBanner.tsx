'use client';

import { useOffline } from '@/hooks/useOffline';
import { WifiOff } from 'lucide-react';

export function OfflineBanner() {
  const { isOnline } = useOffline();

  if (isOnline) return null;

  return (
    <div className="offline-banner flex items-center justify-center gap-2">
      <WifiOff className="w-4 h-4" />
      <span>You are offline. Some features may be limited.</span>
    </div>
  );
}
