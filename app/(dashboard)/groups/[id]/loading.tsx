export default function GroupDetailLoading() {
  return (
    <div className="page-content pb-10 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-secondary" />
          <div className="space-y-1.5">
            <div className="h-6 w-32 rounded bg-secondary" />
            <div className="h-3.5 w-16 rounded bg-secondary/60" />
          </div>
        </div>
        <div className="h-8 w-24 rounded-full bg-secondary" />
      </div>

      {/* Total Expenses Card */}
      <div className="p-5 rounded-2xl bg-secondary/40 border border-border/30 mb-6 space-y-2">
        <div className="h-3 w-20 rounded bg-secondary/60" />
        <div className="h-8 w-36 rounded bg-secondary" />
      </div>

      {/* Balances Section */}
      <div className="mb-6 space-y-3">
        <div className="h-4 w-16 rounded bg-secondary" />
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between p-3 rounded-xl bg-secondary/40 border border-border/30">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-secondary" />
                <div className="space-y-1.5">
                  <div className="h-3.5 w-24 rounded bg-secondary" />
                  <div className="h-2.5 w-32 rounded bg-secondary/60" />
                </div>
              </div>
              <div className="h-4 w-16 rounded bg-secondary" />
            </div>
          ))}
        </div>
      </div>

      {/* Debts Section */}
      <div className="mb-6 space-y-3">
        <div className="h-4 w-28 rounded bg-secondary" />
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="flex items-center justify-between p-3.5 rounded-xl bg-secondary/40 border border-border/30">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-secondary" />
                <div className="h-3.5 w-36 rounded bg-secondary" />
              </div>
              <div className="h-7 w-20 rounded-full bg-secondary" />
            </div>
          ))}
        </div>
      </div>

      {/* Expenses/Activity Section */}
      <div className="space-y-3">
        <div className="h-4 w-32 rounded bg-secondary" />
        <div className="space-y-0.5">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="flex items-center gap-3 py-3 border-b border-border/30 last:border-0">
              <div className="w-10 h-10 rounded-full bg-secondary shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-28 rounded bg-secondary" />
                <div className="h-2.5 w-36 rounded bg-secondary/60" />
              </div>
              <div className="h-3.5 w-16 rounded bg-secondary" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
