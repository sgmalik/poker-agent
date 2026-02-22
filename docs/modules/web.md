# Web Module Documentation (Next.js PWA)

## Overview

The web module (`web/`) implements a Progressive Web App (PWA) frontend using Next.js 14 with the App Router. It provides a mobile-friendly interface to all poker coach features with offline support.

**Key Features:**
- Mobile-responsive design with Tailwind CSS
- Offline support via IndexedDB caching
- Real-time AI chat via WebSocket
- PWA installable on mobile devices

---

## Module Structure

```
web/
├── src/
│   ├── app/                  # Next.js App Router pages
│   │   ├── layout.tsx        # Root layout (navigation, providers)
│   │   ├── page.tsx          # Home page (dashboard)
│   │   ├── hands/
│   │   │   └── page.tsx      # Hand evaluator
│   │   ├── ranges/
│   │   │   └── page.tsx      # GTO range viewer
│   │   ├── quiz/
│   │   │   └── page.tsx      # Quiz system
│   │   ├── sessions/
│   │   │   └── page.tsx      # Session tracker
│   │   ├── history/
│   │   │   └── page.tsx      # Hand history
│   │   └── coach/
│   │       └── page.tsx      # AI chat
│   │
│   ├── components/           # React components
│   │   ├── Navigation.tsx    # Bottom navigation bar
│   │   ├── OfflineBanner.tsx # Offline status indicator
│   │   ├── RangeMatrix.tsx   # 13x13 hand matrix
│   │   ├── Button.tsx        # Styled button
│   │   ├── Card.tsx          # Card container
│   │   ├── Input.tsx         # Form inputs
│   │   ├── Loading.tsx       # Loading spinner
│   │   └── SyncProvider.tsx  # Offline sync context
│   │
│   ├── hooks/                # React hooks
│   │   ├── useOffline.ts     # Network status detection
│   │   ├── useWebSocket.ts   # WebSocket connection
│   │   └── useSync.ts        # IndexedDB sync queue
│   │
│   └── lib/                  # Utilities
│       ├── api.ts            # API client functions
│       ├── types.ts          # TypeScript type definitions
│       ├── store.ts          # Zustand state management
│       └── db.ts             # IndexedDB operations
│
├── public/
│   └── manifest.json         # PWA manifest
│
├── package.json              # npm dependencies
├── next.config.js            # Next.js configuration
├── tailwind.config.js        # Tailwind CSS configuration
└── tsconfig.json             # TypeScript configuration
```

---

## Pages (App Router)

### Layout: `app/layout.tsx`

Root layout wrapping all pages with navigation and providers.

```tsx
import { Navigation } from '@/components/Navigation';
import { OfflineBanner } from '@/components/OfflineBanner';
import { SyncProvider } from '@/components/SyncProvider';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-900 text-white min-h-screen pb-20">
        <SyncProvider>
          <OfflineBanner />
          <main className="container mx-auto p-4">
            {children}
          </main>
          <Navigation />
        </SyncProvider>
      </body>
    </html>
  );
}
```

### Page: `app/hands/page.tsx`

Hand evaluator with equity and spot analysis.

**Features:**
- Input hero hand and board
- Calculate hand strength
- Run equity simulations
- Full spot analysis

**State Management:**
```tsx
const [heroHand, setHeroHand] = useState('');
const [board, setBoard] = useState('');
const [result, setResult] = useState<EvaluateResponse | null>(null);
const [loading, setLoading] = useState(false);
```

### Page: `app/ranges/page.tsx`

GTO range viewer with 13x13 matrix visualization.

**Features:**
- Position selector
- Action selector (dynamic based on position)
- Interactive range matrix
- Range statistics

**Key Pattern - Cascading Selects:**
```tsx
// When position changes, update available actions
useEffect(() => {
  if (selectedPosition) {
    const posData = positions?.positions.find(p => p.position === selectedPosition);
    setAvailableActions(posData?.actions || []);
    setSelectedAction('');  // Reset action
  }
}, [selectedPosition, positions]);
```

### Page: `app/quiz/page.tsx`

Multiple-choice quiz system.

**States:**
```tsx
type QuizState = 'setup' | 'question' | 'feedback' | 'results';
```

**Flow:**
1. `setup` - Select topic, difficulty, count
2. `question` - Display question with A/B/C/D options
3. `feedback` - Show if correct + explanation
4. `results` - Final score and review

**Multiple Choice Implementation:**
```tsx
{currentQuestion.options.map((option, idx) => (
  <button
    key={idx}
    onClick={() => setUserAnswer(option)}
    className={`w-full text-left px-4 py-3 rounded-lg ${
      userAnswer === option
        ? 'bg-green-600 border-green-500'
        : 'bg-gray-700 border-gray-600'
    }`}
  >
    <span className="font-semibold mr-2">{['A', 'B', 'C', 'D'][idx]}.</span>
    {option}
  </button>
))}
```

### Page: `app/sessions/page.tsx`

Poker session tracker with statistics and bankroll chart.

**Features:**
- Session list with filtering
- Create/edit sessions
- Statistics dashboard
- Bankroll progression chart (Recharts)

**Recharts Integration:**
```tsx
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

<ResponsiveContainer width="100%" height={300}>
  <LineChart data={bankrollData}>
    <XAxis dataKey="date" />
    <YAxis />
    <Tooltip />
    <Line type="monotone" dataKey="cumulative_profit" stroke="#10b981" />
  </LineChart>
</ResponsiveContainer>
```

### Page: `app/history/page.tsx`

Hand history manager.

**Features:**
- Hand history list
- Tag filtering
- Create/view hands
- Statistics by position

### Page: `app/coach/page.tsx`

AI coach chat interface via WebSocket.

**WebSocket Flow:**
```tsx
const { isConnected, sendMessage, connect } = useWebSocket({
  url: wsUrl,
  onMessage: (message) => {
    setIsThinking(false);
    addChatMessage(message);
  },
  autoReconnect: true,
});

// Connect on mount
useEffect(() => {
  if (isOnline && !hasConnectedRef.current) {
    hasConnectedRef.current = true;
    connect();
  }
}, [isOnline, connect]);
```

---

## Components

### Navigation.tsx

Bottom navigation bar for mobile.

```tsx
const navItems = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/hands', icon: Calculator, label: 'Hands' },
  { href: '/ranges', icon: Grid3X3, label: 'Ranges' },
  { href: '/quiz', icon: Brain, label: 'Quiz' },
  { href: '/sessions', icon: TrendingUp, label: 'Sessions' },
  { href: '/coach', icon: MessageCircle, label: 'Coach' },
];
```

### RangeMatrix.tsx

13x13 grid displaying poker hand ranges.

```tsx
interface RangeMatrixProps {
  matrix: boolean[][];  // 13x13 boolean array
  labels: string[];     // ['A', 'K', 'Q', ..., '2']
}

// Above diagonal = suited (e.g., AKs)
// Below diagonal = offsuit (e.g., AKo)
// Diagonal = pairs (e.g., AA)
```

### Card.tsx

Container component for content sections.

```tsx
interface CardProps {
  title?: string;
  children: React.ReactNode;
}

export function Card({ title, children }: CardProps) {
  return (
    <div className="bg-gray-800 rounded-lg p-4">
      {title && <h2 className="text-lg font-semibold mb-3">{title}</h2>}
      {children}
    </div>
  );
}
```

### Button.tsx

Styled button with loading state.

```tsx
interface ButtonProps {
  onClick?: () => void;
  disabled?: boolean;
  loading?: boolean;
  variant?: 'primary' | 'secondary' | 'ghost';
  children: React.ReactNode;
}
```

### Input.tsx

Form inputs including Select dropdown.

```tsx
export function Input({ label, ...props }: InputProps) { ... }
export function TextArea({ label, ...props }: TextAreaProps) { ... }
export function Select({ label, options, ...props }: SelectProps) { ... }
```

---

## Hooks

### useOffline.ts

Detects network status for offline handling.

```tsx
export function useOffline() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return { isOnline };
}
```

### useWebSocket.ts

Manages WebSocket connection with auto-reconnect.

```tsx
interface UseWebSocketOptions {
  url: string;
  onMessage?: (message: ChatMessage) => void;
  onConnect?: () => void;
  onDisconnect?: () => void;
  autoReconnect?: boolean;
  reconnectInterval?: number;
}

export function useWebSocket(options: UseWebSocketOptions) {
  const wsRef = useRef<WebSocket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  // Use refs for callbacks to avoid dependency issues
  const onMessageRef = useRef(options.onMessage);
  useEffect(() => {
    onMessageRef.current = options.onMessage;
  }, [options.onMessage]);

  const connect = useCallback(() => {
    const ws = new WebSocket(options.url);
    ws.onopen = () => setIsConnected(true);
    ws.onclose = () => {
      setIsConnected(false);
      if (options.autoReconnect) {
        setTimeout(connect, options.reconnectInterval);
      }
    };
    ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      onMessageRef.current?.(data);
    };
    wsRef.current = ws;
  }, [options.url, options.autoReconnect, options.reconnectInterval]);

  return { isConnected, connect, sendMessage, disconnect };
}
```

**Critical Pattern - Ref for Callbacks:**
```tsx
// BAD - causes infinite reconnection loop
useEffect(() => {
  // connect depends on onMessage, which changes every render
}, [onMessage]);

// GOOD - use ref for stable reference
const onMessageRef = useRef(onMessage);
useEffect(() => {
  onMessageRef.current = onMessage;
}, [onMessage]);
```

### useSync.ts

IndexedDB sync queue for offline changes.

```tsx
export function useSync() {
  const { isOnline } = useOffline();

  // Sync pending changes when back online
  useEffect(() => {
    if (isOnline) {
      syncPendingChanges();
    }
  }, [isOnline]);

  const addToSyncQueue = async (type: string, action: string, data: any) => {
    await db.syncQueue.add({ type, action, data, timestamp: Date.now() });
  };

  return { addToSyncQueue };
}
```

---

## Library: lib/api.ts

API client for all backend calls.

```tsx
const API_BASE = '/api';

async function fetchApi<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: 'Unknown error' }));
    throw new ApiError(response.status, error.detail);
  }

  return response.json();
}

// Organized by domain
export const handsApi = {
  evaluate: (data: EvaluateRequest) =>
    fetchApi<EvaluateResponse>('/hands/evaluate', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  // ...
};

export const rangesApi = {
  getPositions: () => fetchApi<PositionsResponse>('/ranges/positions'),
  getRange: (position: string, action: string) =>
    fetchApi<RangeResponse>(`/ranges/${position}/${action}`),
  // ...
};
```

---

## Library: lib/types.ts

TypeScript types mirroring Pydantic schemas.

```tsx
// Must match api/schemas/*.py exactly
export interface EvaluateRequest {
  hero_hand: string;
  board?: string;
}

export interface EvaluateResponse {
  hero_hand: string;
  board?: string;
  hand_rank: string;
  hand_description: string;
  rank_class: number;
}

export interface QuizQuestionResponse {
  session_id: string;
  question_id: string;
  question_number: number;
  total_questions: number;
  question: string;
  options: string[];  // Multiple choice options
  topic: string;
  difficulty: string;
}
```

---

## Library: lib/store.ts

Zustand state management.

```tsx
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppStore {
  // Chat messages (persisted)
  chatMessages: ChatMessage[];
  addChatMessage: (message: ChatMessage) => void;
  clearChatMessages: () => void;

  // Active quiz session
  activeQuizSessionId: string | null;
  setActiveQuizSessionId: (id: string | null) => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      chatMessages: [],
      addChatMessage: (message) =>
        set((state) => ({
          chatMessages: [...state.chatMessages, message],
        })),
      clearChatMessages: () => set({ chatMessages: [] }),

      activeQuizSessionId: null,
      setActiveQuizSessionId: (id) => set({ activeQuizSessionId: id }),
    }),
    {
      name: 'poker-coach-storage',
    }
  )
);
```

---

## Library: lib/db.ts

IndexedDB operations using idb library.

```tsx
import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface PokerCoachDB extends DBSchema {
  ranges: {
    key: string;
    value: RangesDataResponse;
  };
  quizBank: {
    key: string;
    value: QuizBankResponse;
  };
  syncQueue: {
    key: number;
    value: {
      type: string;
      action: string;
      data: unknown;
      timestamp: number;
    };
    indexes: { 'by-timestamp': number };
  };
}

let db: IDBPDatabase<PokerCoachDB>;

export async function initDB() {
  db = await openDB<PokerCoachDB>('poker-coach', 1, {
    upgrade(db) {
      db.createObjectStore('ranges');
      db.createObjectStore('quizBank');
      const syncStore = db.createObjectStore('syncQueue', {
        keyPath: 'id',
        autoIncrement: true,
      });
      syncStore.createIndex('by-timestamp', 'timestamp');
    },
  });
}

export async function cacheRanges(data: RangesDataResponse) {
  await db.put('ranges', data, 'all');
}

export async function getCachedRanges(): Promise<RangesDataResponse | undefined> {
  return db.get('ranges', 'all');
}
```

---

## Offline Strategy

### What Works Offline

| Feature | Support | How |
|---------|---------|-----|
| Range Viewer | Full | Ranges cached in IndexedDB |
| Quiz System | Full | Quiz bank cached, results queued |
| Sessions | Full | CRUD queued, synced when online |
| History | Full | CRUD queued, synced when online |
| Hand Evaluator | Partial | Previous results cached |
| AI Coach | None | Shows offline message + history |

### Sync Queue Pattern

```tsx
// When offline, add to queue
if (!isOnline) {
  await addToSyncQueue('sessions', 'create', sessionData);
  // Update local state optimistically
  return;
}

// When online, call API normally
await sessionsApi.create(sessionData);
```

### Initial Data Load

```tsx
// On first visit (online), cache static data
useEffect(() => {
  async function cacheStaticData() {
    const [ranges, quizBank] = await Promise.all([
      dataApi.getRanges(),
      dataApi.getQuizBank(),
    ]);
    await cacheRanges(ranges);
    await cacheQuizBank(quizBank);
  }

  if (isOnline && !hasCached) {
    cacheStaticData();
  }
}, [isOnline]);
```

---

## PWA Configuration

### manifest.json

```json
{
  "name": "Poker Coach",
  "short_name": "Poker",
  "description": "Poker coaching and study app",
  "start_url": "/",
  "display": "standalone",
  "background_color": "#111827",
  "theme_color": "#10b981",
  "icons": [
    {
      "src": "/icons/icon-192.png",
      "sizes": "192x192",
      "type": "image/png"
    },
    {
      "src": "/icons/icon-512.png",
      "sizes": "512x512",
      "type": "image/png"
    }
  ]
}
```

### next.config.js

```js
const withPWA = require('next-pwa')({
  dest: 'public',
  disable: process.env.NODE_ENV === 'development',
});

module.exports = withPWA({
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8000/api/:path*',
      },
    ];
  },
});
```

---

## Styling with Tailwind

### Configuration

```js
// tailwind.config.js
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // Custom colors if needed
      },
    },
  },
  plugins: [],
};
```

### Common Patterns

```tsx
// Card container
className="bg-gray-800 rounded-lg p-4"

// Primary button
className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-lg"

// Input field
className="bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-white"

// Disabled state
className="disabled:opacity-50 disabled:cursor-not-allowed"

// Loading spinner
className="animate-spin"
```

---

## Running the Web App

```bash
# Install dependencies
cd web && npm install

# Development
npm run dev
# Available at http://localhost:3000

# Production build
npm run build
npm start

# Note: Requires API server running on port 8000
```

---

## Key Principles

1. **Pages are Thin** - Business logic in hooks and lib, pages just compose
2. **TypeScript Everywhere** - All props and state typed
3. **Offline-First** - Always consider offline case
4. **Mobile-First** - Design for small screens, scale up
5. **Match API Types** - TypeScript types must mirror Pydantic schemas
6. **Use Refs for Callbacks** - Prevent infinite loops in useEffect
