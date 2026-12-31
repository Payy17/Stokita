export default function StoreLoading() {
  return (
    <div className="min-h-screen bg-[#f5f3ee] text-[#11221a]">
      <div className="h-16 bg-[#fcfbf9] border-b border-[rgb(17_34_26/0.09)] px-4 flex items-center justify-between max-w-6xl mx-auto">
        <div className="h-7 w-28 rounded-full bg-[#e8ede9] animate-pulse" />
        <div className="flex gap-2">
          <div className="h-10 w-24 rounded-full bg-[#e8ede9] animate-pulse" />
          <div className="h-10 w-24 rounded-full bg-[#e8ede9] animate-pulse" />
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
        <div className="h-32 rounded-[18px] bg-[#162e22]/90 animate-pulse" />
        <div className="flex gap-2.5 overflow-hidden">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-11 w-32 shrink-0 rounded-full bg-[#fcfbf9] border border-[rgb(17_34_26/0.09)] animate-pulse" />
          ))}
        </div>
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="rounded-[18px] bg-[#fcfbf9] border border-[rgb(17_34_26/0.09)] overflow-hidden">
              <div className="aspect-[4/3] bg-[#e8ede9] animate-pulse" />
              <div className="p-4 space-y-3">
                <div className="h-3 w-20 rounded bg-[#e8ede9] animate-pulse" />
                <div className="h-4 w-3/4 rounded bg-[#e8ede9] animate-pulse" />
                <div className="h-6 w-1/2 rounded bg-[#e8ede9] animate-pulse" />
                <div className="h-11 w-full rounded-full bg-[#e8ede9] animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
