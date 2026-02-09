"use client";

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
      <button onClick={reset} className="btn btn-sm btn-error">
        Retry
      </button>
    </div>
  );
}
