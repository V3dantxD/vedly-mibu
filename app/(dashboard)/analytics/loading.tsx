export default function AnalyticsLoading() {
  return (
    <div className="page-content pb-10 animate-pulse">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div className="space-y-1.5">
          <div className="h-7 w-24 rounded bg-secondary" />
          <div className="h-3 w-40 rounded bg-secondary/60" />
        </div>
        <div className="w-9 h-9 rounded-full bg-secondary" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column */}
        <div className="lg:col-span-3 space-y-6">

          {/* Summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="p-4 rounded-2xl bg-secondary/40 border border-border/30 space-y-3">
                <div className="h-2.5 w-14 rounded bg-secondary/60" />
                <div className="h-5 w-16 rounded bg-secondary" />
                <div className="h-2 w-20 rounded bg-secondary/40" />
              </div>
            ))}
          </div>

          {/* MoM + Top Expense */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-secondary/30 border border-border/30 h-28 space-y-3">
              <div className="h-2.5 w-20 rounded bg-secondary/60" />
              <div className="h-6 w-16 rounded bg-secondary" />
              <div className="h-2.5 w-28 rounded bg-secondary/40" />
            </div>
            <div className="p-4 rounded-2xl bg-secondary/30 border border-border/30 h-28 space-y-3">
              <div className="h-2.5 w-20 rounded bg-secondary/60" />
              <div className="h-7 w-7 rounded-xl bg-secondary" />
              <div className="h-5 w-14 rounded bg-secondary" />
            </div>
          </div>

          {/* Bar Chart */}
          <div className="p-6 rounded-3xl bg-secondary/30 border border-border/30">
            <div className="h-4 w-36 rounded bg-secondary mb-2" />
            <div className="h-3 w-24 rounded bg-secondary/60 mb-6" />
            <div className="h-[180px] flex items-end justify-between gap-3 px-12">
              {[65, 80, 45, 90, 55, 70].map((h, i) => (
                <div key={i} className="flex-1 rounded-t-lg bg-secondary/50" style={{ height: `${h}%` }} />
              ))}
            </div>
          </div>

          {/* Line Chart */}
          <div className="p-6 rounded-3xl bg-secondary/30 border border-border/30">
            <div className="h-4 w-32 rounded bg-secondary mb-2" />
            <div className="h-3 w-24 rounded bg-secondary/60 mb-6" />
            <div className="h-[160px] rounded-xl bg-secondary/20" />
          </div>

          {/* Day of week */}
          <div className="p-6 rounded-3xl bg-secondary/30 border border-border/30 space-y-4">
            <div className="h-4 w-32 rounded bg-secondary mb-1" />
            <div className="h-3 w-44 rounded bg-secondary/60" />
            {[1, 2, 3, 4, 5, 6, 7].map(i => (
              <div key={i} className="flex items-center gap-3">
                <div className="w-7 h-2.5 rounded bg-secondary/60" />
                <div className="flex-1 h-4 rounded-full bg-secondary/40" />
                <div className="w-12 h-2.5 rounded bg-secondary/40" />
              </div>
            ))}
          </div>
        </div>

        {/* Right Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Pie chart card */}
          <div className="p-6 rounded-3xl bg-secondary/30 border border-border/30">
            <div className="h-4 w-24 rounded bg-secondary mb-2" />
            <div className="h-3 w-32 rounded bg-secondary/60 mb-6" />
            <div className="flex justify-center mb-6">
              <div className="w-[170px] h-[170px] rounded-full border-[22px] border-secondary/50 bg-transparent" />
            </div>
            <div className="space-y-2.5">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="flex items-center justify-between py-1.5">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-secondary" />
                    <div className="h-3 w-16 rounded bg-secondary" />
                  </div>
                  <div className="h-3 w-12 rounded bg-secondary/60" />
                </div>
              ))}
            </div>
          </div>

          {/* Payment methods card */}
          <div className="p-6 rounded-3xl bg-secondary/30 border border-border/30 space-y-4">
            <div className="h-4 w-36 rounded bg-secondary mb-2" />
            <div className="h-3 w-20 rounded bg-secondary/60" />
            {[1, 2, 3].map(i => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between">
                  <div className="h-3 w-24 rounded bg-secondary" />
                  <div className="h-3 w-14 rounded bg-secondary/60" />
                </div>
                <div className="w-full h-1.5 rounded-full bg-secondary/40" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
