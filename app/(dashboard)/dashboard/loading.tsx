export default function DashboardLoading() {
  return (
    <div className="space-y-6 sm:space-y-8">
      <div className="space-y-2">
        <div className="skeleton h-7 w-56" />
        <div className="skeleton h-4 w-72" />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="card card-border border-base-300/50 bg-base-100 p-4">
            <div className="skeleton h-4 w-24" />
            <div className="skeleton mt-3 h-8 w-16" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <div className="card card-border border-base-300/50 bg-base-100 p-4 sm:p-6">
          <div className="skeleton h-6 w-32" />
          <div className="mt-3 space-y-2">
            <div className="skeleton h-14 w-full" />
            <div className="skeleton h-14 w-full" />
            <div className="skeleton h-14 w-full" />
          </div>
        </div>
        <div className="card card-border border-base-300/50 bg-base-100 p-4 sm:p-6">
          <div className="skeleton h-6 w-40" />
          <div className="skeleton mt-4 h-44 w-full" />
        </div>
      </div>
    </div>
  );
}
