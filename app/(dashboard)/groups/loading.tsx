export default function GroupsLoading() {
  return (
    <div className="page-content animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="space-y-1.5">
          <div className="h-7 w-20 rounded bg-secondary" />
          <div className="h-3 w-28 rounded bg-secondary/60" />
        </div>
        <div className="h-10 w-28 rounded-full bg-secondary" />
      </div>

      {/* Search */}
      <div className="h-11 w-full rounded-2xl bg-secondary/40 border border-border/30 mb-6" />

      {/* Summary card */}
      <div className="mb-8 p-6 rounded-3xl bg-secondary/30 border border-border/30 flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-2.5 w-20 rounded bg-secondary/60" />
          <div className="h-6 w-32 rounded bg-secondary" />
          <div className="h-2.5 w-28 rounded bg-secondary/60" />
        </div>
        <div className="h-8 w-24 rounded bg-secondary" />
      </div>

      {/* Group cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="p-5 rounded-2xl bg-secondary/30 border border-border/30 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-secondary" />
              <div className="space-y-1.5 flex-1">
                <div className="h-3.5 w-24 rounded bg-secondary" />
                <div className="h-2.5 w-16 rounded bg-secondary/60" />
              </div>
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <div className="h-2.5 w-10 rounded bg-secondary/60" />
                <div className="h-3 w-16 rounded bg-secondary" />
              </div>
              <div className="h-6 w-20 rounded-full bg-secondary/40" />
            </div>
            <div className="flex -space-x-1.5">
              {[1, 2, 3].map(j => (
                <div key={j} className="w-6 h-6 rounded-full bg-secondary border-2 border-background" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
