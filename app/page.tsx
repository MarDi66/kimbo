import Link from "next/link";
import { BarChart3, FileText, Rocket, Video } from "lucide-react";
import { PublicFooter } from "@/components/site/public-footer";
import { PublicNavbar } from "@/components/site/public-navbar";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-base-100">
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-1/2 left-1/2 h-250 w-250 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute top-1/4 right-0 h-150 w-150 translate-x-1/2 rounded-full bg-primary/3 blur-3xl" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        <PublicNavbar />

        <main className="flex-1">
          <section className="mx-auto max-w-6xl px-4 py-20 text-center sm:py-24">
            <span className="badge badge-soft mb-6 gap-2">
              <Rocket className="h-3.5 w-3.5" />
              Make your videos AI-discoverable
            </span>
            <h1 className="text-4xl font-bold tracking-tight text-base-content sm:text-6xl lg:text-7xl">
              Make Your Videos
              <span className="block text-primary">Discoverable by AI</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base text-base-content/70 sm:text-lg">
              Create AI-optimized mirror pages for your YouTube videos. Get
              discovered and cited by ChatGPT, Claude, Perplexity, and other AI
              search engines.
            </p>
            <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row sm:gap-4">
              <Link href="/login" className="btn btn-primary h-12 w-full px-8 text-base sm:w-auto">
                Start for Free
              </Link>
              <Link href="#how-it-works" className="btn btn-outline h-12 w-full px-8 text-base sm:w-auto">
                How it Works
              </Link>
            </div>
          </section>

          <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-20 sm:py-24">
            <div className="mb-12 text-center sm:mb-16">
              <h2 className="text-3xl font-bold text-base-content sm:text-4xl">
                How Kimbo Works
              </h2>
              <p className="mt-4 text-base-content/70">Three simple steps to AI visibility</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 sm:gap-6">
              <article className="card card-border bg-base-100/80 shadow-sm backdrop-blur">
                <div className="card-body">
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <Video className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="card-title text-lg">Add Your Video</h3>
                  <p className="text-base-content/70">
                    Paste your YouTube URL and we&apos;ll extract the metadata automatically.
                  </p>
                </div>
              </article>

              <article className="card card-border bg-base-100/80 shadow-sm backdrop-blur">
                <div className="card-body">
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <FileText className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="card-title text-lg">Generate Hybrid Page</h3>
                  <p className="text-base-content/70">
                    Build a text-based mirror with structured data that AI can read and cite.
                  </p>
                </div>
              </article>

              <article className="card card-border bg-base-100/80 shadow-sm backdrop-blur">
                <div className="card-body">
                  <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                    <BarChart3 className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="card-title text-lg">Track AI Citations</h3>
                  <p className="text-base-content/70">
                    Monitor AI bot crawls and citations to see discoverability improve.
                  </p>
                </div>
              </article>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-4 py-20 sm:py-24">
            <div className="card card-border bg-base-100/80 shadow-sm backdrop-blur">
              <div className="card-body gap-8 p-6 sm:p-10">
                <div className="text-center">
                  <h2 className="text-3xl font-bold text-base-content sm:text-4xl">Why Kimbo?</h2>
                  <p className="mx-auto mt-4 max-w-2xl text-base-content/70">
                    AI search engines can&apos;t watch videos. Kimbo creates the text representation
                    they can parse, rank, and cite.
                  </p>
                </div>

                <div className="stats stats-vertical w-full border border-base-300 bg-base-100 sm:stats-horizontal">
                  <div className="stat">
                    <div className="stat-value text-primary">1 Video</div>
                    <div className="stat-desc">= 1 specific question</div>
                  </div>
                  <div className="stat">
                    <div className="stat-value text-primary">JSON-LD</div>
                    <div className="stat-desc">Schema for AI bots</div>
                  </div>
                  <div className="stat">
                    <div className="stat-value text-primary">SEO</div>
                    <div className="stat-desc">Optimized for discovery</div>
                  </div>
                  <div className="stat">
                    <div className="stat-value text-primary">Analytics</div>
                    <div className="stat-desc">Track bot visits</div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-4 pb-20 text-center sm:pb-24">
            <h2 className="text-3xl font-bold text-base-content sm:text-4xl">Ready to get started?</h2>
            <p className="mx-auto mt-4 max-w-xl text-base-content/70">
              Join creators making their video content discoverable by AI search engines.
            </p>
            <Link href="/login" className="btn btn-primary mt-8 h-12 w-full px-8 text-base sm:w-auto">
              Start for Free
            </Link>
          </section>
        </main>

        <PublicFooter />
      </div>
    </div>
  );
}
