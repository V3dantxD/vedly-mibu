export default function ProfileLoading() {
  return (
    <div className="page-content pb-16 max-w-xl space-y-8 animate-pulse">
      {/* Header */}
      <div className="space-y-1">
        <div className="h-7 w-20 rounded bg-secondary" />
        <div className="h-3 w-36 rounded bg-secondary/60" />
      </div>

      {/* User Card */}
      <div className="p-6 rounded-3xl bg-foreground/90">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-background/20" />
          <div className="space-y-2 flex-1">
            <div className="h-5 w-32 rounded bg-background/20" />
            <div className="h-3 w-48 rounded bg-background/10" />
          </div>
        </div>
      </div>

      {/* Feature Highlights */}
      <div className="space-y-3">
        <div className="h-2.5 w-32 rounded bg-secondary/60" />
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="p-4 rounded-2xl bg-secondary/40 border border-border/30 space-y-3">
              <div className="flex items-center justify-between">
                <div className="w-8 h-8 rounded-xl bg-secondary" />
                <div className="h-4 w-16 rounded-full bg-secondary/60" />
              </div>
              <div className="space-y-1">
                <div className="h-3 w-20 rounded bg-secondary" />
                <div className="h-2.5 w-28 rounded bg-secondary/60" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Budget */}
      <div className="space-y-2">
        <div className="h-2.5 w-20 rounded bg-secondary/60" />
        <div className="p-4 rounded-2xl bg-secondary/40 border border-border/30 space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-secondary" />
            <div className="space-y-1 flex-1">
              <div className="h-3.5 w-24 rounded bg-secondary" />
              <div className="h-2.5 w-36 rounded bg-secondary/60" />
            </div>
          </div>
          <div className="flex gap-2">
            <div className="flex-1 h-10 rounded-xl bg-secondary" />
            <div className="w-16 h-10 rounded-xl bg-secondary" />
          </div>
        </div>
      </div>

      {/* Preferences */}
      <div className="space-y-2">
        <div className="h-2.5 w-24 rounded bg-secondary/60" />
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-secondary/40 border border-border/30">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-secondary" />
              <div className="space-y-1">
                <div className="h-3.5 w-24 rounded bg-secondary" />
                <div className="h-2.5 w-28 rounded bg-secondary/60" />
              </div>
            </div>
            <div className="h-8 w-24 rounded-xl bg-secondary" />
          </div>
        ))}
      </div>

      {/* Logout */}
      <div className="h-13 w-full rounded-2xl bg-secondary/40" />
    </div>
  );
}
