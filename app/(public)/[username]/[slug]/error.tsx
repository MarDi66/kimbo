"use client";

export default function PublicVideoError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-base-100">
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-base-content">
          Video page unavailable
        </h1>
        <p className="mt-2 text-sm text-base-content/70">
          We couldn&apos;t load this video right now.
        </p>
        <button
          onClick={reset}
          className="btn mt-6 inline-flex items-center rounded-full bg-primary px-5 py-2 text-sm font-semibold text-primary-content"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
