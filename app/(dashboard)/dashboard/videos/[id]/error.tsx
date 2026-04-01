"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function VideoEditorError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div role="alert" className="alert alert-error alert-soft flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-semibold">Unable to load this video</h2>
        <p className="text-sm">The video editor could not be loaded right now.</p>
      </div>
      <div className="flex w-full gap-2 sm:w-auto mt-4">
        <Button
          type="button"
          variant="destructive"
          size="sm"
          onClick={reset}
          className="flex-1 sm:flex-none"
        >
          Retry
        </Button>
        <Link href="/dashboard/videos" className="btn btn-sm btn-outline flex-1 sm:flex-none">
          Back to Videos
        </Link>
      </div>
    </div>
  );
}
