'use client';

import { useEffect, useCallback } from 'react';
import { useAppStore } from '@/lib/store';
import { dataApi, sessionsApi, historyApi } from '@/lib/api';
import {
  cacheRanges,
  cacheQuizQuestions,
  cacheSessions,
  cacheHandHistories,
  getSyncQueue,
  clearSyncQueueItem,
  isDataCached,
} from '@/lib/db';

export function useSync() {
  const { isOnline, isSyncing, setSyncing, setLastSyncAt } = useAppStore();

  const syncPendingChanges = useCallback(async () => {
    if (!isOnline) return;

    const queue = await getSyncQueue();
    if (queue.length === 0) return;

    for (const item of queue) {
      try {
        if (item.type === 'session') {
          if (item.action === 'create') {
            await sessionsApi.create(item.data as unknown as Parameters<typeof sessionsApi.create>[0]);
          } else if (item.action === 'update') {
            const { id, ...data } = item.data as { id: number; [key: string]: unknown };
            await sessionsApi.update(id, data as Parameters<typeof sessionsApi.update>[1]);
          } else if (item.action === 'delete') {
            await sessionsApi.delete((item.data as { id: number }).id);
          }
        } else if (item.type === 'history') {
          if (item.action === 'create') {
            await historyApi.create(item.data as unknown as Parameters<typeof historyApi.create>[0]);
          } else if (item.action === 'update') {
            const { id, ...data } = item.data as { id: number; [key: string]: unknown };
            await historyApi.update(id, data as Parameters<typeof historyApi.update>[1]);
          } else if (item.action === 'delete') {
            await historyApi.delete((item.data as { id: number }).id);
          }
        }

        await clearSyncQueueItem(item.id);
      } catch (e) {
        console.error('Failed to sync item:', item, e);
        // Keep in queue for retry
      }
    }
  }, [isOnline]);

  const syncStaticData = useCallback(async () => {
    if (!isOnline) return;

    setSyncing(true);
    try {
      // Sync ranges
      const rangesData = await dataApi.getRanges();
      await cacheRanges(rangesData.ranges);

      // Sync quiz questions
      const quizData = await dataApi.getQuizBank();
      await cacheQuizQuestions(quizData.questions);

      // Sync sessions
      const sessionsData = await sessionsApi.list({ limit: 100 });
      await cacheSessions(sessionsData.sessions);

      // Sync hand histories
      const historiesData = await historyApi.list({ limit: 100 });
      await cacheHandHistories(historiesData.hands);

      setLastSyncAt(new Date());
    } catch (e) {
      console.error('Failed to sync static data:', e);
    } finally {
      setSyncing(false);
    }
  }, [isOnline, setSyncing, setLastSyncAt]);

  const initialSync = useCallback(async () => {
    const cached = await isDataCached();

    if (!cached.ranges || !cached.quiz) {
      await syncStaticData();
    }
  }, [syncStaticData]);

  // Initial sync on mount
  useEffect(() => {
    if (isOnline) {
      initialSync();
    }
  }, [isOnline, initialSync]);

  // Sync pending changes when coming online
  useEffect(() => {
    if (isOnline) {
      syncPendingChanges();
    }
  }, [isOnline, syncPendingChanges]);

  return {
    isSyncing,
    syncStaticData,
    syncPendingChanges,
  };
}
