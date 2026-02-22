import { openDB, type IDBPDatabase } from 'idb';
import type {
  RangeData,
  QuizQuestion,
  SessionResponse,
  HandHistoryResponse,
} from './types';

const DB_NAME = 'poker-coach';
const DB_VERSION = 1;

interface PokerCoachDB {
  ranges: {
    key: string;
    value: RangeData;
    indexes: { 'by-position': string };
  };
  quizQuestions: {
    key: string;
    value: QuizQuestion;
    indexes: { 'by-topic': string; 'by-difficulty': string };
  };
  sessions: {
    key: number;
    value: SessionResponse & { synced: boolean };
    indexes: { 'by-date': string };
  };
  handHistories: {
    key: number;
    value: HandHistoryResponse & { synced: boolean };
    indexes: { 'by-date': string };
  };
  syncQueue: {
    key: string;
    value: {
      id: string;
      type: 'session' | 'history';
      action: 'create' | 'update' | 'delete';
      data: Record<string, unknown>;
      timestamp: number;
    };
  };
  metadata: {
    key: string;
    value: {
      key: string;
      value: string | number;
      updatedAt: number;
    };
  };
}

let dbInstance: IDBPDatabase<PokerCoachDB> | null = null;

export async function getDB(): Promise<IDBPDatabase<PokerCoachDB>> {
  if (dbInstance) return dbInstance;

  dbInstance = await openDB<PokerCoachDB>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // Ranges store
      if (!db.objectStoreNames.contains('ranges')) {
        const rangesStore = db.createObjectStore('ranges', {
          keyPath: 'position',
        });
        rangesStore.createIndex('by-position', 'position');
      }

      // Quiz questions store
      if (!db.objectStoreNames.contains('quizQuestions')) {
        const quizStore = db.createObjectStore('quizQuestions', {
          keyPath: 'id',
        });
        quizStore.createIndex('by-topic', 'topic');
        quizStore.createIndex('by-difficulty', 'difficulty');
      }

      // Sessions store
      if (!db.objectStoreNames.contains('sessions')) {
        const sessionsStore = db.createObjectStore('sessions', {
          keyPath: 'id',
          autoIncrement: true,
        });
        sessionsStore.createIndex('by-date', 'date');
      }

      // Hand histories store
      if (!db.objectStoreNames.contains('handHistories')) {
        const historiesStore = db.createObjectStore('handHistories', {
          keyPath: 'id',
          autoIncrement: true,
        });
        historiesStore.createIndex('by-date', 'created_at');
      }

      // Sync queue store
      if (!db.objectStoreNames.contains('syncQueue')) {
        db.createObjectStore('syncQueue', { keyPath: 'id' });
      }

      // Metadata store
      if (!db.objectStoreNames.contains('metadata')) {
        db.createObjectStore('metadata', { keyPath: 'key' });
      }
    },
  });

  return dbInstance;
}

// Range operations
export async function cacheRanges(ranges: RangeData[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('ranges', 'readwrite');
  await Promise.all(ranges.map((range) => tx.store.put(range)));
  await tx.done;

  // Update metadata
  await setMetadata('ranges_cached_at', Date.now());
  await setMetadata('ranges_version', '1.0');
}

export async function getCachedRange(
  position: string,
  action: string
): Promise<RangeData | undefined> {
  const db = await getDB();
  const ranges = await db.getAll('ranges');
  return ranges.find((r) => r.position === position && r.action === action);
}

export async function getAllCachedRanges(): Promise<RangeData[]> {
  const db = await getDB();
  return db.getAll('ranges');
}

// Quiz operations
export async function cacheQuizQuestions(questions: QuizQuestion[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('quizQuestions', 'readwrite');
  await Promise.all(questions.map((q) => tx.store.put(q)));
  await tx.done;

  await setMetadata('quiz_cached_at', Date.now());
  await setMetadata('quiz_version', '1.0');
}

export async function getCachedQuizQuestions(
  topic?: string,
  difficulty?: string
): Promise<QuizQuestion[]> {
  const db = await getDB();
  let questions = await db.getAll('quizQuestions');

  if (topic) {
    questions = questions.filter((q) => q.topic === topic);
  }
  if (difficulty) {
    questions = questions.filter((q) => q.difficulty === difficulty);
  }

  return questions;
}

// Session operations
export async function cacheSessions(sessions: SessionResponse[]): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('sessions', 'readwrite');
  await Promise.all(
    sessions.map((s) => tx.store.put({ ...s, synced: true }))
  );
  await tx.done;
}

export async function getCachedSessions(): Promise<SessionResponse[]> {
  const db = await getDB();
  return db.getAll('sessions');
}

export async function saveSessionOffline(
  session: Omit<SessionResponse, 'id'>
): Promise<number> {
  const db = await getDB();
  const id = await db.add('sessions', {
    ...session,
    id: -Date.now(), // Negative ID for offline-created
    synced: false,
  } as SessionResponse & { synced: boolean });

  // Add to sync queue
  await addToSyncQueue('session', 'create', { ...session, tempId: id });

  return id as number;
}

// Hand history operations
export async function cacheHandHistories(
  histories: HandHistoryResponse[]
): Promise<void> {
  const db = await getDB();
  const tx = db.transaction('handHistories', 'readwrite');
  await Promise.all(
    histories.map((h) => tx.store.put({ ...h, synced: true }))
  );
  await tx.done;
}

export async function getCachedHandHistories(): Promise<HandHistoryResponse[]> {
  const db = await getDB();
  return db.getAll('handHistories');
}

export async function saveHandHistoryOffline(
  history: Omit<HandHistoryResponse, 'id'>
): Promise<number> {
  const db = await getDB();
  const id = await db.add('handHistories', {
    ...history,
    id: -Date.now(),
    synced: false,
  } as HandHistoryResponse & { synced: boolean });

  await addToSyncQueue('history', 'create', { ...history, tempId: id });

  return id as number;
}

// Sync queue operations
export async function addToSyncQueue(
  type: 'session' | 'history',
  action: 'create' | 'update' | 'delete',
  data: Record<string, unknown>
): Promise<void> {
  const db = await getDB();
  await db.add('syncQueue', {
    id: `${type}-${action}-${Date.now()}`,
    type,
    action,
    data,
    timestamp: Date.now(),
  });
}

export async function getSyncQueue(): Promise<
  Array<{
    id: string;
    type: 'session' | 'history';
    action: 'create' | 'update' | 'delete';
    data: Record<string, unknown>;
    timestamp: number;
  }>
> {
  const db = await getDB();
  return db.getAll('syncQueue');
}

export async function clearSyncQueueItem(id: string): Promise<void> {
  const db = await getDB();
  await db.delete('syncQueue', id);
}

// Metadata operations
export async function setMetadata(
  key: string,
  value: string | number
): Promise<void> {
  const db = await getDB();
  await db.put('metadata', { key, value, updatedAt: Date.now() });
}

export async function getMetadata(
  key: string
): Promise<string | number | undefined> {
  const db = await getDB();
  const meta = await db.get('metadata', key);
  return meta?.value;
}

// Check if data is cached
export async function isDataCached(): Promise<{
  ranges: boolean;
  quiz: boolean;
}> {
  const rangesCachedAt = await getMetadata('ranges_cached_at');
  const quizCachedAt = await getMetadata('quiz_cached_at');

  return {
    ranges: !!rangesCachedAt,
    quiz: !!quizCachedAt,
  };
}
