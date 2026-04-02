import Link from "next/link";
import { BrandLink } from "@/components/site/brand-link";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-3">
          <BrandLink
            className="gap-2"
            imageClassName="h-9 w-9 rounded-xl"
          />
          <p className="max-w-sm text-sm text-muted-foreground">
            AI-readable mirror pages for video creators who want visibility in search and LLMs.
          </p>
        </div>

        <nav className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
          <Link className="transition-colors hover:text-foreground" href="/blog">
            Blog
          </Link>
          <Link className="transition-colors hover:text-foreground" href="/privacy">
            Privacy
          </Link>
          <Link className="transition-colors hover:text-foreground" href="/terms">
            Terms
          </Link>
          <Link className="transition-colors hover:text-foreground" href="/login">
            Log in
          </Link>
          <span className="text-xs text-muted-foreground md:pl-4">
            © {new Date().getFullYear()} Kimbo
          </span>
        </nav>
      </div>
    </footer>
  );
}
