export default function Loading() {
  return (
    <div className="space-y-4">
      <div className="h-6 w-40 animate-pulse rounded bg-base-200" />
      <div className="h-4 w-64 animate-pulse rounded bg-base-200" />
      <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="h-96 animate-pulse rounded-lg bg-base-200" />
        <div className="h-80 animate-pulse rounded-lg bg-base-200" />
      </div>
    </div>
  );
}
