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
          <Badge variant="secondary" className="mb-6 gap-2">
            <Rocket className="h-3.5 w-3.5" />
            Make your videos AI-discoverable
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
                  <Video className="h-6 w-6 text-primary" />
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
                  <FileText className="h-6 w-6 text-primary" />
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
                  <BarChart3 className="h-6 w-6 text-primary" />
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
