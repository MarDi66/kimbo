export default function PublicVideosLoading() {
  return (
    <div className="min-h-screen bg-base-100">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <div className="h-7 w-32 animate-pulse rounded bg-base-200 sm:h-8" />
        <div className="mt-2 h-4 w-64 animate-pulse rounded bg-base-200" />
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-base-300/60"
            >
              <div className="aspect-video animate-pulse bg-base-200" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-3/4 animate-pulse rounded bg-base-200" />
                <div className="h-3 w-full animate-pulse rounded bg-base-200" />
                <div className="h-3 w-1/2 animate-pulse rounded bg-base-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
