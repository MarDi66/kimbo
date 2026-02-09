export default function PublicCreatorLoading() {
  return (
    <div className="min-h-screen bg-base-100">
      <div className="mx-auto max-w-5xl px-4 py-6 sm:py-10">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="h-16 w-16 animate-pulse rounded-full bg-base-200 sm:h-20 sm:w-20" />
          <div className="space-y-2">
            <div className="h-6 w-40 animate-pulse rounded bg-base-200" />
            <div className="h-4 w-64 animate-pulse rounded bg-base-200" />
          </div>
        </div>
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
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
