'use client';

import { useEffect } from 'react';
import { useSync } from '@/hooks/useSync';
import { useOffline } from '@/hooks/useOffline';

export function SyncProvider({ children }: { children: React.ReactNode }) {
  const { isOnline } = useOffline();
  const { syncStaticData, syncPendingChanges } = useSync();

  // Initial sync when app loads
  useEffect(() => {
    if (isOnline) {
      syncStaticData();
    }
  }, [isOnline, syncStaticData]);

  // Sync pending changes when coming back online
  useEffect(() => {
    if (isOnline) {
      syncPendingChanges();
    }
  }, [isOnline, syncPendingChanges]);

  return <>{children}</>;
}
