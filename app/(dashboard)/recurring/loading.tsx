export default function RecurringLoading() {
  return (
    <div className="page-content pb-16 max-w-xl space-y-6">
      {/* Header skeleton */}
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-secondary/60 animate-pulse" />
        <div className="space-y-1.5">
          <div className="h-5 w-32 rounded-lg bg-secondary/60 animate-pulse" />
          <div className="h-3 w-48 rounded-lg bg-secondary/40 animate-pulse" />
        </div>
      </div>
      {/* Stats row skeleton */}
      <div className="grid grid-cols-3 gap-3">
        {[...Array(3)].map((_, i) => (
          <div key={i} className="p-4 rounded-2xl bg-secondary/30 animate-pulse space-y-2">
            <div className="h-3 w-12 rounded bg-secondary/60" />
            <div className="h-5 w-8 rounded bg-secondary/60" />
          </div>
        ))}
      </div>
      {/* Filter tabs skeleton */}
      <div className="flex gap-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-8 w-16 rounded-full bg-secondary/40 animate-pulse" />
        ))}
      </div>
      {/* Card skeletons */}
      {[...Array(4)].map((_, i) => (
        <div key={i} className="p-4 rounded-2xl bg-secondary/30 animate-pulse space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-secondary/60" />
            <div className="flex-1 space-y-1.5">
              <div className="h-4 w-32 rounded bg-secondary/60" />
              <div className="h-3 w-20 rounded bg-secondary/40" />
            </div>
            <div className="h-6 w-16 rounded-full bg-secondary/60" />
          </div>
          <div className="flex gap-2">
            <div className="h-7 w-16 rounded-lg bg-secondary/40" />
            <div className="h-7 w-16 rounded-lg bg-secondary/40" />
          </div>
        </div>
      ))}
    </div>
  );
}
