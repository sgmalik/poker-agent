'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeft, Home } from 'lucide-react';

interface BackNavProps {
  showHome?: boolean;
  backLabel?: string;
}

export function BackNav({ showHome = true, backLabel = 'Back' }: BackNavProps) {
  const router = useRouter();

  return (
    <div className="flex items-center gap-4 mb-4">
      <button
        onClick={() => router.back()}
        className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span className="text-sm">{backLabel}</span>
      </button>
      {showHome && (
        <button
          onClick={() => router.push('/')}
          className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
        >
          <Home className="w-4 h-4" />
          <span className="text-sm">Home</span>
        </button>
      )}
    </div>
  );
}
