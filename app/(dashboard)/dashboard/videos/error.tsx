"use client";

import Link from "next/link";

export default function VideosError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div role="alert" className="alert alert-error alert-soft flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-semibold">Unable to load videos</h2>
        <p className="text-sm">We could not fetch your videos right now.</p>
      </div>
      <div className="flex w-full gap-2 sm:w-auto">
        <button onClick={reset} className="btn btn-sm btn-error flex-1 sm:flex-none">
          Retry
        </button>
        <Link href="/dashboard/videos/new" className="btn btn-sm btn-outline flex-1 sm:flex-none">
          Import Video
        </Link>
      </div>
    </div>
  );
}
