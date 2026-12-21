/** Placeholder shown instantly while a screen's data loads. */
export function Skeleton({ rows = 4, title = true, wide = false }: { rows?: number; title?: boolean; wide?: boolean }) {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      {title && <div className="mb-4 h-7 w-40 rounded-lg bg-stone-200" />}
      <div className={`grid gap-2.5 ${wide ? 'md:grid-cols-2' : ''}`}>
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="rounded-2xl border border-stone-200 bg-white p-4">
            <div className="h-4 w-2/3 rounded bg-stone-200" />
            <div className="mt-2 h-3 w-1/2 rounded bg-stone-100" />
            <div className="mt-4 h-3 w-1/3 rounded bg-stone-100" />
          </div>
        ))}
      </div>
    </div>
  );
}
