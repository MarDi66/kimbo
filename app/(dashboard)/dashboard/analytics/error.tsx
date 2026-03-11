"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function AnalyticsDashboardError({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="space-y-3 rounded-xl border border-base-300/50 bg-base-100 p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-base-content">
        Unable to load analytics
      </h2>
      <p className="text-sm text-base-content/70">
        Something went wrong while loading your analytics. Please try again.
      </p>
      <Button type="button" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
