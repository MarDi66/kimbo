"use client";

import { Button } from "@/components/ui/button";

export default function DashboardError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div role="alert" className="alert alert-error alert-soft">
      <div>
        <h2 className="font-semibold">Unable to load dashboard</h2>
        <p className="text-sm">Something went wrong while fetching your dashboard data.</p>
      </div>
      <Button type="button" variant="destructive" size="sm" onClick={reset}>
        Retry
      </Button>
    </div>
  );
}
