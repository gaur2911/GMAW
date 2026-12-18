/**
 * Grey placeholder blocks shown the instant a tab is tapped, while the real page is still loading
 * on the server. It makes switching tabs feel immediate even on a slow connection.
 */
export function PageSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-4" role="status" aria-label="Loading">
      <div className="h-8 w-2/3 animate-pulse rounded-lg bg-surface-2" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-surface-2" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-2xl border border-border bg-surface p-4">
          <div className="h-5 w-1/3 animate-pulse rounded bg-surface-2" />
          <div className="h-4 w-full animate-pulse rounded bg-surface-2" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-surface-2" />
        </div>
      ))}
      <span className="sr-only">Loading</span>
    </div>
  );
}
