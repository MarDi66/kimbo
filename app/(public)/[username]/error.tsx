"use client";

import { Button } from "@/components/ui/button";

export default function PublicCreatorError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-base-100">
      <div className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-base-content">
          Creator page unavailable
        </h1>
        <p className="mt-2 text-sm text-base-content/70">
          We couldn&apos;t load this creator&apos;s videos.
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
