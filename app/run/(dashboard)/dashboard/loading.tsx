export default function DashboardLoading() {
  return (
    <div className="p-6 space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="space-y-1.5">
          <div className="h-3 w-32 bg-zinc-800" />
          <div className="h-2.5 w-52 bg-zinc-800/50" />
        </div>
        <div className="h-6 w-14 bg-zinc-800" />
      </div>

      {/* Status cards */}
      <div className="grid grid-cols-3 gap-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="border border-zinc-800 bg-zinc-950 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="h-2 w-28 bg-zinc-800" />
              <div className="h-3 w-3 bg-zinc-800 rounded-full" />
            </div>
            <div className="h-3.5 w-24 bg-zinc-800/80" />
            <div className="h-2 w-full bg-zinc-800/40" />
          </div>
        ))}
      </div>

      {/* CTA block */}
      <div className="border border-zinc-700 bg-zinc-900 p-6 flex flex-col items-center gap-3">
        <div className="h-2 w-20 bg-zinc-800" />
        <div className="h-3.5 w-64 bg-zinc-800/80" />
        <div className="h-2.5 w-80 bg-zinc-800/50" />
        <div className="h-9 w-44 bg-zinc-800 mt-1" />
      </div>

      {/* Feed table */}
      <div className="border border-zinc-800">
        {/* Table header bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 bg-zinc-950">
          <div className="h-2.5 w-40 bg-zinc-800" />
          <div className="h-2.5 w-20 bg-zinc-800/50" />
        </div>
        {/* Column labels */}
        <div className="grid grid-cols-[160px_1fr_90px_110px_80px] px-4 py-1.5 gap-4 border-b border-zinc-800 bg-zinc-950">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-1.5 bg-zinc-800/60" />
          ))}
        </div>
        {/* Rows */}
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className={[
              "grid grid-cols-[160px_1fr_90px_110px_80px] px-4 py-3 gap-4",
              "border-b border-zinc-800 last:border-b-0",
              i % 2 === 0 ? "bg-background" : "bg-[#0c0c0e]",
            ].join(" ")}
          >
            <div className="h-2.5 w-28 bg-zinc-800" />
            <div className="h-2.5 bg-zinc-800/70" style={{ width: `${55 + (i * 13) % 35}%` }} />
            <div className="h-2.5 w-10 bg-zinc-800/60" />
            <div className="h-2.5 w-20 bg-zinc-800/60" />
            <div className="h-2.5 w-14 bg-zinc-800/50" />
          </div>
        ))}
      </div>
    </div>
  )
}
