export default function AddExpenseLoading() {
  return (
    <div className="page-content max-w-4xl w-full flex flex-col min-h-[calc(100vh-120px)] justify-center items-center animate-pulse">
      <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 w-full max-w-3xl mx-auto">
        {/* Left Column */}
        <div className="flex-1 w-full flex flex-col justify-center max-w-sm space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-full bg-secondary" />
            <div className="h-3 w-24 rounded bg-secondary" />
            <div className="w-10" />
          </div>

          {/* Type Toggle */}
          <div className="flex items-center p-1 rounded-2xl bg-secondary/60 border border-border/30">
            <div className="flex-1 py-2 rounded-xl bg-secondary" />
            <div className="flex-1 py-2 rounded-xl bg-transparent" />
          </div>

          {/* Date Pills */}
          <div className="flex items-center justify-center gap-2">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="w-14 h-16 rounded-2xl bg-secondary/60" />
            ))}
          </div>

          {/* Amount */}
          <div className="text-center space-y-2">
            <div className="h-3 w-16 rounded bg-secondary/60 mx-auto" />
            <div className="h-14 w-48 rounded-xl bg-secondary mx-auto" />
          </div>

          {/* Merchant */}
          <div className="flex justify-center">
            <div className="h-8 w-60 rounded-full bg-secondary/60" />
          </div>
        </div>

        {/* Right Column — Numpad */}
        <div className="flex-1 w-full max-w-sm flex flex-col justify-center space-y-4">
          <div className="grid grid-cols-3 gap-3">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="w-14 h-14 rounded-full bg-secondary/60 justify-self-center" />
            ))}
          </div>
          <div className="h-13 w-full rounded-2xl bg-secondary" />
        </div>
      </div>
    </div>
  );
}
