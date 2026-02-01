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
    <div className="space-y-3 rounded-xl border border-border/50 bg-card p-4 sm:p-6">
      <h2 className="text-lg font-semibold text-foreground">
        Unable to load analytics
      </h2>
      <p className="text-sm text-muted-foreground">
        Something went wrong while loading your analytics. Please try again.
      </p>
      <Button variant="outline" onClick={reset}>
        Try again
      </Button>
    </div>
  );
}
