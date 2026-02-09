"use client";

export default function PublicCreatorError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-background">
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-foreground">
          Creator page unavailable
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          We couldn&apos;t load this creator&apos;s videos.
        </p>
        <button
          onClick={reset}
          className="btn mt-6 inline-flex items-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
