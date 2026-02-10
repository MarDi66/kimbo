"use client";

export default function BillingError({
  reset,
}: {
  reset: () => void;
}) {
  return (
    <div
      role="alert"
      className="alert alert-error alert-soft flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <div>
        <h2 className="font-semibold">Unable to load billing data</h2>
        <p className="text-sm">Please try again in a few seconds.</p>
      </div>
      <button onClick={reset} className="btn btn-sm btn-error w-full sm:w-auto">
        Retry
      </button>
    </div>
  );
}
