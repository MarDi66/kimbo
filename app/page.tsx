import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Image from "next/image";
import { BarChart3, FileText, Rocket, Video } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background">
      {/* Background gradient */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -top-1/2 left-1/2 h-250 w-250 -translate-x-1/2 rounded-full bg-primary/5 blur-3xl" />
        <div className="absolute top-1/4 right-0 h-150 w-150 translate-x-1/2 rounded-full bg-primary/3 blur-3xl" />
      </div>

      {/* Header */}
      <header className="relative z-10 border-b border-border/50 bg-background/80 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
          <Link
            href="/"
            className="flex items-center gap-2 text-xl font-bold text-foreground"
          >
            <Image src="/kimbo_logo.webp" alt="Kimbo Logo" width={40} height={40} className="h-5 w-5" />
            Kimbo
          </Link>
          <nav className="flex items-center gap-3">
            <button className="btn">
              <Link href="/login">Log in</Link>
            </button>
            <button className="btn">
              <Link href="/login">Get Started</Link>
            </button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10">
        <section className="mx-auto max-w-6xl px-4 py-24 text-center">
          <span className="badge mb-6 gap-2">
            <Rocket className="h-3.5 w-3.5" />
            Make your videos AI-discoverable
          </span>
          <h1 className="text-5xl font-bold tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            Make Your Videos
            <span className="badge block text-primary">Discoverable by AI</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Create AI-optimized mirror pages for your YouTube videos. Get
            discovered and cited by ChatGPT, Claude, Perplexity, and other AI
            search engines.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <button className="btn h-12 px-8 text-base">
              <Link href="/login">Start for Free</Link>
            </button>
            <button
              className="btn h-12 px-8 text-base"
            >
              <Link href="#how-it-works">How it Works</Link>
            </button>
          </div>
        </section>

        {/* Features */}
        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-24">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
              How Kimbo Works
            </h2>
            <p className="mt-4 text-muted-foreground">
              Three simple steps to AI visibility
            </p>
          </div>

          <div className="grid gap-8 sm:grid-cols-3">
            <div className="border-border/50 bg-card/50 backdrop-blur-sm">
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <Video className="h-6 w-6 text-primary" />
                </div>
                <div>Add Your Video</div>
                <div>
                  Paste your YouTube URL and we&apos;ll extract the metadata
                  automatically.
                </div>
              </div>
            </div>

            <div className="border-border/50 bg-card/50 backdrop-blur-sm">
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <FileText className="h-6 w-6 text-primary" />
                </div>
                <div>Generate Hybrid Page</div>
                <div>
                  We create a text-based mirror with structured data that AI can
                  read and cite.
                </div>
              </div>
            </div>

            <div className="border-border/50 bg-card/50 backdrop-blur-sm">
              <div>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <BarChart3 className="h-6 w-6 text-primary" />
                </div>
                <div>Track AI Citations</div>
                <div>
                  Monitor when AI bots crawl your pages and when you get cited
                  in AI answers.
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Value Proposition */}
        <section className="mx-auto max-w-6xl px-4 py-24">
          <div className="rounded-3xl border border-border/50 bg-card/30 p-12 backdrop-blur-sm">
            <div className="text-center">
              <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
                Why Kimbo?
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
                AI search engines like ChatGPT and Claude can&apos;t watch
                videos. They need text. Kimbo creates the perfect text-based
                representation of your video content, making it discoverable and
                citable by AI.
              </p>
            </div>

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <div className="border-0 bg-primary/5">
                <div className="pt-6">
                  <p className="text-3xl font-bold text-primary">1 Video</p>
                  <p className="text-sm text-muted-foreground">
                    = 1 Specific Question
                  </p>
                </div>
              </div>
              <div className="border-0 bg-primary/5">
                <div className="pt-6">
                  <p className="text-3xl font-bold text-primary">JSON-LD</p>
                  <p className="text-sm text-muted-foreground">
                    Schema for AI bots
                  </p>
                </div>
              </div>
              <div className="border-0 bg-primary/5">
                <div className="pt-6">
                  <p className="text-3xl font-bold text-primary">SEO</p>
                  <p className="text-sm text-muted-foreground">
                    Optimized for discovery
                  </p>
                </div>
              </div>
              <div className="border-0 bg-primary/5">
                <div className="pt-6">
                  <p className="text-3xl font-bold text-primary">Analytics</p>
                  <p className="text-sm text-muted-foreground">
                    Track bot visits
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="mx-auto max-w-6xl px-4 py-24">
          <div className="text-center">
            <h2 className="text-3xl font-bold text-foreground sm:text-4xl">
              Ready to get started?
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
              Join creators who are making their video content discoverable by
              AI search engines.
            </p>
            <button className="btn mt-8 h-12 px-8 text-base">
              <Link href="/login">Start for Free</Link>
            </button>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-border/50 py-8">
        <div className="mx-auto max-w-6xl px-4 text-center text-sm text-muted-foreground">
          © {new Date().getFullYear()} Kimbo. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
