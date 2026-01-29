export default function PublicVideoLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-8 md:py-12">
        <div className="h-4 w-32 animate-pulse rounded bg-muted sm:h-5" />
        <div className="mt-3 h-8 w-3/4 animate-pulse rounded bg-muted sm:h-10" />
        <div className="mt-4 h-4 w-48 animate-pulse rounded bg-muted" />
        <div className="mt-6 aspect-video animate-pulse rounded-lg bg-muted sm:rounded-xl" />
        <div className="mt-8 space-y-2">
          <div className="h-5 w-40 animate-pulse rounded bg-muted" />
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-5/6 animate-pulse rounded bg-muted" />
        </div>
      </div>
    </div>
  );
}
