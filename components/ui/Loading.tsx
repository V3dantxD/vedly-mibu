'use client';

export default function Loading() {
  return (
    <div className="w-full space-y-4 animate-pulse p-4">
      {/* Mini header skeleton */}
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-secondary" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-1/4 rounded bg-secondary" />
          <div className="h-3 w-1/3 rounded bg-secondary" />
        </div>
      </div>
      {/* Content box skeleton */}
      <div className="h-32 w-full rounded-2xl bg-secondary/60" />
      {/* Sub-item skeletons */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between">
          <div className="h-3.5 w-1/2 rounded bg-secondary" />
          <div className="h-3.5 w-16 rounded bg-secondary" />
        </div>
        <div className="flex items-center justify-between">
          <div className="h-3.5 w-1/3 rounded bg-secondary" />
          <div className="h-3.5 w-20 rounded bg-secondary" />
        </div>
      </div>
    </div>
  );
}
