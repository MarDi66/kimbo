"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Error({ reset }: { reset: () => void }) {
  return (
    <div className="rounded-lg border border-error/40 bg-error/10 p-6 text-sm text-error">
      <h2 className="text-base font-semibold">Something went wrong</h2>
      <p className="mt-2 text-sm text-error/90">
        We couldn’t load the YouTube import flow. Please try again.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Button type="button" onClick={reset} className="w-full sm:w-auto">
          Retry
        </Button>
        <Link href="/dashboard/settings" className="btn w-full sm:w-auto">
          Go to Settings
        </Link>
      </div>
    </div>
  );
}
