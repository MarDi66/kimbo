export default function VideoEditorLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="skeleton h-4 w-28" />
        <div className="skeleton h-8 w-3/4" />
      </div>

      <div className="card card-border border-base-300/50 bg-base-100 p-4 sm:p-6">
        <div className="skeleton h-6 w-40" />
        <div className="skeleton mt-4 h-10 w-full" />
      </div>

      <div className="card card-border border-base-300/50 bg-base-100 p-4 sm:p-6">
        <div className="skeleton h-6 w-32" />
        <div className="mt-4 space-y-2">
          <div className="skeleton h-10 w-full" />
          <div className="skeleton h-24 w-full" />
        </div>
      </div>
    </div>
  );
}
