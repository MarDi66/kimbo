import Link from "next/link";
import { ArrowRightIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";

export function BlogCta() {
  return (
    <aside
      data-nosnippet=""
      className="mt-12 rounded-2xl border border-primary/20 bg-primary/5 p-8 sm:p-10 text-center"
    >
      <p className="font-mono text-xl font-bold tracking-tight sm:text-2xl">
        SEO and GEO, handled.
      </p>
      <p className="mx-auto mt-2 max-w-xl text-sm text-muted-foreground sm:text-base">
        Kimbo turns your videos into structured, AI-readable pages — optimized
        for Google rankings and AI citations alike.
      </p>
      <Button asChild size="lg" className="mt-6">
        <Link href="/login">
          Try Kimbo free
          <ArrowRightIcon className="size-4" />
        </Link>
      </Button>
    </aside>
  );
}
