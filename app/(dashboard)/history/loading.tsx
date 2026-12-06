export default function HistoryLoading() {
  return (
    <div className="page-content space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="h-7 w-20 rounded bg-secondary" />
        <div className="flex gap-2">
          <div className="w-10 h-10 rounded-full bg-secondary" />
          <div className="w-10 h-10 rounded-full bg-secondary" />
        </div>
      </div>

      {/* Search */}
      <div className="h-12 w-full rounded-2xl bg-secondary/40 border border-border/30" />

      {/* Transaction list */}
      <div className="space-y-0.5">
        {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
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
  );
}
