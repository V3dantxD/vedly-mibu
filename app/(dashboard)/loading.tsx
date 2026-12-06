export default function DashboardLoading() {
  return (
    <div className="page-content-wide animate-pulse">
      {/* Header skeleton */}
      <div className="flex items-center justify-between mb-8">
        <div className="space-y-2">
          <div className="h-8 w-48 rounded-xl bg-secondary" />
          <div className="h-3 w-32 rounded bg-secondary/60" />
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-10 rounded-full bg-secondary" />
          <div className="h-10 w-10 rounded-full bg-secondary" />
        </div>
      </div>

      {/* Desktop Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-8 items-start">
        {/* Left Column */}
        <div className="lg:col-span-3 space-y-6">
          {/* Balance + Stats Row */}
          <div className="space-y-4">
            <div className="h-3 w-24 rounded bg-secondary/60" />
            <div className="h-12 w-56 rounded-xl bg-secondary" />
            <div className="flex gap-3">
              <div className="flex-1 p-4 rounded-2xl bg-secondary/40 border border-border/30 space-y-2">
                <div className="h-2.5 w-12 rounded bg-secondary" />
                <div className="h-5 w-20 rounded bg-secondary" />
              </div>
              <div className="flex-1 p-4 rounded-2xl bg-secondary/40 border border-border/30 space-y-2">
                <div className="h-2.5 w-12 rounded bg-secondary" />
                <div className="h-5 w-20 rounded bg-secondary" />
              </div>
            </div>
          </div>

          {/* Budget Progress skeleton */}
          <div className="p-4 rounded-2xl bg-secondary/40 border border-border/30 space-y-2">
            <div className="h-3 w-28 rounded bg-secondary" />
            <div className="h-2.5 w-full rounded-full bg-secondary" />
            <div className="h-2.5 w-20 rounded bg-secondary/60" />
          </div>

          {/* Chart skeleton */}
          <div className="p-6 rounded-3xl bg-secondary/30 border border-border/30">
            <div className="h-4 w-32 rounded bg-secondary mb-2" />
            <div className="h-3 w-20 rounded bg-secondary/60 mb-6" />
            <div className="h-[140px] rounded-xl bg-secondary/40" />
          </div>

          {/* Month pills skeleton */}
          <div className="flex gap-2 overflow-hidden">
            {[1, 2, 3, 4, 5, 6].map(i => (
              <div key={i} className="h-7 w-10 rounded-full bg-secondary flex-shrink-0" />
            ))}
          </div>

          {/* Calendar skeleton */}
          <div className="p-5 rounded-3xl bg-secondary/30 border border-border/30">
            <div className="flex items-center justify-between mb-4">
              <div className="h-3 w-28 rounded bg-secondary" />
              <div className="flex gap-1">
                <div className="w-7 h-7 rounded-full bg-secondary" />
                <div className="w-7 h-7 rounded-full bg-secondary" />
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 mb-1">
              {[1, 2, 3, 4, 5, 6, 7].map(i => (
                <div key={i} className="h-3 rounded bg-secondary/50" />
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: 35 }).map((_, i) => (
                <div key={i} className="aspect-square rounded-xl bg-secondary/40" />
              ))}
            </div>
          </div>
        </div>

        {/* Right Column — Transactions */}
        <div className="lg:col-span-2">
          <div className="p-5 md:p-6 rounded-3xl bg-secondary/30 border border-border/30">
            <div className="flex items-center justify-between mb-5">
              <div className="h-4 w-36 rounded bg-secondary" />
              <div className="h-6 w-16 rounded-full bg-secondary" />
            </div>
            <div className="space-y-1">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <div key={i} className="flex items-center gap-3 py-3 border-t border-border/30 first:border-t-0">
                  <div className="w-10 h-10 rounded-full bg-secondary flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3.5 w-28 rounded bg-secondary" />
                    <div className="h-2.5 w-20 rounded bg-secondary/60" />
                  </div>
                  <div className="h-3.5 w-16 rounded bg-secondary" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
