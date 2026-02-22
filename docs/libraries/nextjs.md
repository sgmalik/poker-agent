# Next.js & React Library Reference

## Overview

**Next.js** is a React framework for building full-stack web applications. This project uses Next.js 14 with the App Router.

**Official Documentation:** https://nextjs.org/docs

**React Documentation:** https://react.dev/

**Installation:**
```bash
npx create-next-app@latest my-app --typescript --tailwind --app
```

---

## Core Concepts

### Application Structure (App Router)

```
web/src/
├── app/                    # Pages (file-based routing)
│   ├── layout.tsx          # Root layout (wraps all pages)
│   ├── page.tsx            # Home page (/)
│   ├── hands/
│   │   └── page.tsx        # /hands
│   ├── ranges/
│   │   └── page.tsx        # /ranges
│   └── quiz/
│       └── page.tsx        # /quiz
├── components/             # Reusable components
├── hooks/                  # Custom React hooks
└── lib/                    # Utilities
```

---

## Pages (App Router)

### Basic Page

```tsx
// app/page.tsx - Home page at /
export default function HomePage() {
  return (
    <div>
      <h1>Welcome</h1>
    </div>
  );
}
```

### Page with Route Parameters

```tsx
// app/items/[id]/page.tsx - /items/123
export default function ItemPage({ params }: { params: { id: string } }) {
  return <div>Item {params.id}</div>;
}
```

### Layout

```tsx
// app/layout.tsx - Wraps all pages
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <nav>Navigation</nav>
        {children}
        <footer>Footer</footer>
      </body>
    </html>
  );
}
```

---

## Client vs Server Components

### Server Components (Default)

```tsx
// No 'use client' - runs on server
export default async function Page() {
  // Can use async/await directly
  const data = await fetchData();
  return <div>{data}</div>;
}
```

### Client Components

```tsx
// Must use 'use client' for interactivity
'use client';

import { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  );
}
```

### When to Use Each

| Use Server Component | Use Client Component |
|---------------------|---------------------|
| Fetch data | useState, useEffect |
| Access backend resources | Event handlers (onClick) |
| Keep sensitive info server-side | Browser APIs |
| Large dependencies | Interactivity |

---

## React Hooks

### useState - State Management

```tsx
'use client';

import { useState } from 'react';

function Counter() {
  // Declare state variable
  const [count, setCount] = useState(0);
  const [name, setName] = useState('');
  const [items, setItems] = useState<string[]>([]);

  return (
    <>
      <button onClick={() => setCount(count + 1)}>
        Count: {count}
      </button>

      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
      />

      <button onClick={() => setItems([...items, 'new'])}>
        Add Item
      </button>
    </>
  );
}
```

### useEffect - Side Effects

```tsx
'use client';

import { useState, useEffect } from 'react';

function DataFetcher() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  // Runs after render
  useEffect(() => {
    async function fetchData() {
      const response = await fetch('/api/data');
      const json = await response.json();
      setData(json);
      setLoading(false);
    }
    fetchData();
  }, []); // Empty array = run once on mount

  if (loading) return <div>Loading...</div>;
  return <div>{JSON.stringify(data)}</div>;
}
```

### useEffect Dependencies

```tsx
// Run once on mount
useEffect(() => {
  // ...
}, []);

// Run when `id` changes
useEffect(() => {
  fetchItem(id);
}, [id]);

// Run on every render (usually wrong!)
useEffect(() => {
  // ...
}); // No dependency array
```

### useCallback - Memoize Functions

```tsx
'use client';

import { useCallback } from 'react';

function Parent() {
  // Function identity stays stable across renders
  const handleClick = useCallback(() => {
    console.log('clicked');
  }, []);

  return <Child onClick={handleClick} />;
}
```

**When to Use:**
- Passing callbacks to child components
- Callbacks used in useEffect dependencies

### useMemo - Memoize Values

```tsx
'use client';

import { useMemo } from 'react';

function ExpensiveComponent({ items }) {
  // Only recalculate when items change
  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => a.price - b.price);
  }, [items]);

  return <List items={sortedItems} />;
}
```

### useRef - Persist Values

```tsx
'use client';

import { useRef, useEffect } from 'react';

function WebSocketComponent() {
  // Persists across renders, doesn't cause re-render
  const wsRef = useRef<WebSocket | null>(null);
  const hasConnected = useRef(false);

  useEffect(() => {
    if (hasConnected.current) return;
    hasConnected.current = true;

    wsRef.current = new WebSocket('ws://...');

    return () => {
      wsRef.current?.close();
    };
  }, []);
}
```

**useRef vs useState:**
| useRef | useState |
|--------|----------|
| Doesn't cause re-render | Causes re-render |
| Access via `.current` | Direct value |
| For mutable values | For UI state |

---

## Forms and Events

### Controlled Input

```tsx
'use client';

import { useState } from 'react';

function Form() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log({ name, email });
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Name"
      />
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
      />
      <button type="submit">Submit</button>
    </form>
  );
}
```

### Event Types

```tsx
// Form submit
const handleSubmit = (e: React.FormEvent) => { ... }

// Input change
const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => { ... }

// Button click
const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => { ... }

// Select change
const handleSelect = (e: React.ChangeEvent<HTMLSelectElement>) => { ... }

// Keyboard
const handleKeyDown = (e: React.KeyboardEvent) => { ... }
```

---

## Component Patterns

### Props Interface

```tsx
interface ButtonProps {
  onClick: () => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
  children: React.ReactNode;
}

export function Button({
  onClick,
  disabled = false,
  variant = 'primary',
  children,
}: ButtonProps) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={variant === 'primary' ? 'bg-blue-500' : 'bg-gray-500'}
    >
      {children}
    </button>
  );
}
```

### Conditional Rendering

```tsx
function Status({ isOnline }: { isOnline: boolean }) {
  return (
    <div>
      {/* Ternary */}
      {isOnline ? <span>Online</span> : <span>Offline</span>}

      {/* Short-circuit */}
      {isOnline && <span>Connected</span>}

      {/* Early return */}
      {!isOnline && <span>Please connect</span>}
    </div>
  );
}
```

### Rendering Lists

```tsx
function ItemList({ items }: { items: Item[] }) {
  return (
    <ul>
      {items.map((item) => (
        <li key={item.id}>{item.name}</li>
      ))}
    </ul>
  );
}
```

**Always provide a `key` prop when rendering lists!**

### Loading and Error States

```tsx
'use client';

function DataPage() {
  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetchData();
        setData(res);
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!data) return <div>No data</div>;

  return <div>{data.name}</div>;
}
```

---

## Navigation

### Link Component

```tsx
import Link from 'next/link';

function Nav() {
  return (
    <nav>
      <Link href="/">Home</Link>
      <Link href="/about">About</Link>
      <Link href="/items/123">Item 123</Link>
    </nav>
  );
}
```

### Programmatic Navigation

```tsx
'use client';

import { useRouter } from 'next/navigation';

function Form() {
  const router = useRouter();

  const handleSubmit = async () => {
    await saveData();
    router.push('/success');  // Navigate
    // router.back();         // Go back
    // router.refresh();      // Refresh current page
  };
}
```

---

## Data Fetching

### Server Component (Recommended)

```tsx
// app/items/page.tsx - Server component
async function ItemsPage() {
  // Fetches on server
  const items = await fetch('http://api/items').then(r => r.json());

  return (
    <ul>
      {items.map(item => <li key={item.id}>{item.name}</li>)}
    </ul>
  );
}
```

### Client Component

```tsx
// Must be 'use client' for useEffect
'use client';

import { useState, useEffect } from 'react';

function ItemsPage() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    fetch('/api/items')
      .then(r => r.json())
      .then(setItems);
  }, []);

  return <ul>{items.map(item => <li key={item.id}>{item.name}</li>)}</ul>;
}
```

---

## API Routes (Route Handlers)

### Basic API Route

```tsx
// app/api/items/route.ts
import { NextResponse } from 'next/server';

export async function GET() {
  const items = await getItems();
  return NextResponse.json(items);
}

export async function POST(request: Request) {
  const body = await request.json();
  const item = await createItem(body);
  return NextResponse.json(item);
}
```

### Proxy to Backend

```tsx
// next.config.js
module.exports = {
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: 'http://localhost:8000/api/:path*',
      },
    ];
  },
};
```

---

## Styling with Tailwind CSS

### Configuration

```js
// tailwind.config.js
module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
};
```

### Common Classes

```tsx
// Layout
<div className="flex flex-col items-center justify-center">
<div className="grid grid-cols-3 gap-4">
<div className="w-full h-screen">

// Spacing
<div className="p-4 m-2 px-6 py-3">  {/* padding, margin */}
<div className="space-y-4">          {/* vertical spacing between children */}

// Colors
<div className="bg-gray-800 text-white">
<div className="bg-green-600 hover:bg-green-700">
<div className="border border-gray-600">

// Typography
<h1 className="text-2xl font-bold">
<p className="text-sm text-gray-400">

// Responsive
<div className="w-full md:w-1/2 lg:w-1/3">  {/* responsive widths */}

// States
<button className="disabled:opacity-50 disabled:cursor-not-allowed">
<input className="focus:ring-2 focus:ring-green-500">
```

### Dark Theme

```tsx
// Usually with classes
<div className="bg-gray-900 text-white">
  <input className="bg-gray-700 border-gray-600 text-white" />
  <button className="bg-green-600 hover:bg-green-700" />
</div>
```

---

## State Management (Zustand)

### Creating a Store

```tsx
// lib/store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface AppStore {
  count: number;
  increment: () => void;
  items: string[];
  addItem: (item: string) => void;
}

export const useAppStore = create<AppStore>()(
  persist(
    (set) => ({
      count: 0,
      increment: () => set((state) => ({ count: state.count + 1 })),
      items: [],
      addItem: (item) => set((state) => ({
        items: [...state.items, item],
      })),
    }),
    {
      name: 'app-storage', // localStorage key
    }
  )
);
```

### Using the Store

```tsx
'use client';

import { useAppStore } from '@/lib/store';

function Counter() {
  const count = useAppStore((state) => state.count);
  const increment = useAppStore((state) => state.increment);

  return (
    <button onClick={increment}>
      Count: {count}
    </button>
  );
}
```

---

## Custom Hooks

### useOffline Hook

```tsx
// hooks/useOffline.ts
'use client';

import { useState, useEffect } from 'react';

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

### Usage

```tsx
'use client';

import { useOffline } from '@/hooks/useOffline';

function App() {
  const { isOnline } = useOffline();

  return (
    <div>
      {!isOnline && <div>You are offline</div>}
    </div>
  );
}
```

---

## Common Pitfalls

### 1. Missing 'use client'

```tsx
// Error: useState is not defined
import { useState } from 'react';  // Missing 'use client'

// Fix:
'use client';
import { useState } from 'react';
```

### 2. Infinite useEffect Loop

```tsx
// BAD - runs infinitely
useEffect(() => {
  setData(process(data));
}, [data]);  // data changes → effect runs → setData → data changes...

// GOOD - separate state or use functional update
const [rawData, setRawData] = useState(null);
const processedData = useMemo(() => process(rawData), [rawData]);
```

### 3. Callback in Dependencies

```tsx
// BAD - callback creates new function every render
useEffect(() => {
  connect();
}, [connect]);  // connect changes → effect runs → new connect...

// GOOD - use useCallback or useRef
const connectRef = useRef(connect);
useEffect(() => {
  connectRef.current();
}, []);
```

### 4. Missing Keys

```tsx
// BAD - no key
{items.map(item => <li>{item.name}</li>)}

// GOOD - unique key
{items.map(item => <li key={item.id}>{item.name}</li>)}
```

---

## TypeScript Tips

### Component Props

```tsx
interface Props {
  title: string;
  count?: number;
  onSelect: (id: string) => void;
  children: React.ReactNode;
}

function MyComponent({ title, count = 0, onSelect, children }: Props) {
  return <div>{children}</div>;
}
```

### Event Handlers

```tsx
const handleClick: React.MouseEventHandler<HTMLButtonElement> = (e) => {
  // e is properly typed
};

const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
  const value = e.target.value;
};
```

### Generic Components

```tsx
interface ListProps<T> {
  items: T[];
  renderItem: (item: T) => React.ReactNode;
}

function List<T>({ items, renderItem }: ListProps<T>) {
  return <ul>{items.map(renderItem)}</ul>;
}
```

---

## Quick Reference

### Common Imports

```tsx
// React
import { useState, useEffect, useCallback, useMemo, useRef } from 'react';

// Next.js
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { usePathname } from 'next/navigation';

// Types
import type { ReactNode, MouseEvent, ChangeEvent } from 'react';
```

### File Naming

```
page.tsx     → Route page
layout.tsx   → Route layout
loading.tsx  → Loading state
error.tsx    → Error boundary
not-found.tsx → 404 page
```
