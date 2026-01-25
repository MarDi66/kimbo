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
            <svg
              className="h-7 w-7 text-primary"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
            </svg>
            Kimbo
          </Link>
          <nav className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/login">Log in</Link>
            </Button>
            <Button asChild>
              <Link href="/login">Get Started</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10">
        <section className="mx-auto max-w-6xl px-4 py-24 text-center">
          <Badge variant="secondary" className="mb-6">
            🚀 Make your videos AI-discoverable
          </Badge>
          <h1 className="text-5xl font-bold tracking-tight text-foreground sm:text-6xl lg:text-7xl">
            Make Your Videos
            <span className="block text-primary">Discoverable by AI</span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg text-muted-foreground">
            Create AI-optimized mirror pages for your YouTube videos. Get
            discovered and cited by ChatGPT, Claude, Perplexity, and other AI
            search engines.
          </p>
          <div className="mt-10 flex items-center justify-center gap-4">
            <Button size="lg" className="h-12 px-8 text-base" asChild>
              <Link href="/login">Start for Free</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 px-8 text-base"
              asChild
            >
              <Link href="#how-it-works">How it Works</Link>
            </Button>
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
            <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <svg
                    className="h-6 w-6 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M15.75 10.5l4.72-4.72a.75.75 0 011.28.53v11.38a.75.75 0 01-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25h-9A2.25 2.25 0 002.25 7.5v9a2.25 2.25 0 002.25 2.25z"
                    />
                  </svg>
                </div>
                <CardTitle>Add Your Video</CardTitle>
                <CardDescription>
                  Paste your YouTube URL and we&apos;ll extract the metadata
                  automatically.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <svg
                    className="h-6 w-6 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
                    />
                  </svg>
                </div>
                <CardTitle>Generate Hybrid Page</CardTitle>
                <CardDescription>
                  We create a text-based mirror with structured data that AI can
                  read and cite.
                </CardDescription>
              </CardHeader>
            </Card>

            <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
              <CardHeader>
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <svg
                    className="h-6 w-6 text-primary"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
                    />
                  </svg>
                </div>
                <CardTitle>Track AI Citations</CardTitle>
                <CardDescription>
                  Monitor when AI bots crawl your pages and when you get cited
                  in AI answers.
                </CardDescription>
              </CardHeader>
            </Card>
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
              <Card className="border-0 bg-primary/5">
                <CardContent className="pt-6">
                  <p className="text-3xl font-bold text-primary">1 Video</p>
                  <p className="text-sm text-muted-foreground">
                    = 1 Specific Question
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-primary/5">
                <CardContent className="pt-6">
                  <p className="text-3xl font-bold text-primary">JSON-LD</p>
                  <p className="text-sm text-muted-foreground">
                    Schema for AI bots
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-primary/5">
                <CardContent className="pt-6">
                  <p className="text-3xl font-bold text-primary">SEO</p>
                  <p className="text-sm text-muted-foreground">
                    Optimized for discovery
                  </p>
                </CardContent>
              </Card>
              <Card className="border-0 bg-primary/5">
                <CardContent className="pt-6">
                  <p className="text-3xl font-bold text-primary">Analytics</p>
                  <p className="text-sm text-muted-foreground">
                    Track bot visits
                  </p>
                </CardContent>
              </Card>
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
            <Button size="lg" className="mt-8 h-12 px-8 text-base" asChild>
              <Link href="/login">Start for Free</Link>
            </Button>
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
