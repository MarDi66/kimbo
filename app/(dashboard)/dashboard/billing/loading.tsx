export default function BillingLoading() {
  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="space-y-2">
        <div className="skeleton h-7 w-24" />
        <div className="skeleton h-4 w-64" />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card card-border border-base-300/60 bg-base-100">
          <div className="card-body space-y-3">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton h-8 w-32" />
            <div className="skeleton h-4 w-40" />
          </div>
        </div>
        <div className="card card-border border-base-300/60 bg-base-100">
          <div className="card-body space-y-3">
            <div className="skeleton h-4 w-20" />
            <div className="skeleton h-8 w-28" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-4 w-48" />
          </div>
        </div>
      </div>

      <div className="card card-border border-base-300/60 bg-base-100">
        <div className="card-body space-y-3">
          <div className="skeleton h-4 w-72" />
          <div className="skeleton h-10 w-44" />
        </div>
      </div>
    </div>
  );
}
