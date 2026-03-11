"use client";

import { Button } from "@/components/ui/button";

export default function PublicVideosError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-base-100">
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-base-content">
          Something went wrong
        </h1>
        <p className="mt-2 text-sm text-base-content/70">
          We couldn&apos;t load the videos right now.
        </p>
        <Button
          type="button"
          onClick={reset}
          className="mt-6 rounded-full px-5 text-sm font-semibold"
        >
          Try again
        </Button>
      </div>
    </div>
  );
}
