'use client';

interface LoadingProps {
  message?: string;
  className?: string;
}

export function Loading({ message = 'Loading...', className = '' }: LoadingProps) {
  return (
    <div className={`flex flex-col items-center justify-center py-12 ${className}`}>
      <div className="spinner mb-4" />
      <p className="text-gray-400">{message}</p>
    </div>
  );
}

export function LoadingInline({ className = '' }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-2 ${className}`}>
      <div className="spinner w-4 h-4 border-b border-current" />
      <span>Loading...</span>
    </div>
  );
}
