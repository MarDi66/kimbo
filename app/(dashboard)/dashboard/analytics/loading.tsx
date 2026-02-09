export default function AnalyticsDashboardLoading() {
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2">
        <div className="h-6 w-48 animate-pulse rounded-md bg-base-200" />
        <div className="h-4 w-72 animate-pulse rounded-md bg-base-200" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={`stat-skeleton-${index}`}
            className="h-28 animate-pulse rounded-xl border border-base-300/50 bg-base-100"
          />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-64 animate-pulse rounded-xl border border-base-300/50 bg-base-100 lg:col-span-2" />
        <div className="h-64 animate-pulse rounded-xl border border-base-300/50 bg-base-100" />
      </div>
      <div className="h-72 animate-pulse rounded-xl border border-base-300/50 bg-base-100" />
    </div>
  );
}
