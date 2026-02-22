import { create } from 'zustand';
import type { ChatMessage } from './types';

interface AppState {
  // Offline status
  isOnline: boolean;
  setOnline: (online: boolean) => void;

  // Data sync status
  isSyncing: boolean;
  setSyncing: (syncing: boolean) => void;
  lastSyncAt: Date | null;
  setLastSyncAt: (date: Date) => void;

  // Chat state
  chatMessages: ChatMessage[];
  addChatMessage: (message: ChatMessage) => void;
  clearChatMessages: () => void;

  // Quiz state
  activeQuizSessionId: string | null;
  setActiveQuizSessionId: (id: string | null) => void;

  // UI state
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
}

export const useAppStore = create<AppState>((set) => ({
  // Offline status
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  setOnline: (online) => set({ isOnline: online }),

  // Data sync status
  isSyncing: false,
  setSyncing: (syncing) => set({ isSyncing: syncing }),
  lastSyncAt: null,
  setLastSyncAt: (date) => set({ lastSyncAt: date }),

  // Chat state
  chatMessages: [],
  addChatMessage: (message) =>
    set((state) => ({
      chatMessages: [...state.chatMessages, message],
    })),
  clearChatMessages: () => set({ chatMessages: [] }),

  // Quiz state
  activeQuizSessionId: null,
  setActiveQuizSessionId: (id) => set({ activeQuizSessionId: id }),

  // UI state
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
}));
