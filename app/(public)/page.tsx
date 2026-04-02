import Link from "next/link";
import type { Metadata } from "next";
import {
  ArrowRightIcon,
  ChartBarIcon,
  CursorClickIcon,
  GlobeIcon,
  PencilSimpleLineIcon,
  SparkleIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react/ssr";
import { LlmRotator } from "@/components/site/llm-rotator";
import { ScrollToCenterLink } from "@/components/site/scroll-to-center-link";
import { AnimatedStepCard } from "@/components/site/animated-step-card";
import { FeaturesGrid } from "@/components/site/features-grid";
import { PageBlocksGrid } from "@/components/site/page-blocks-grid";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  alternates: {
    canonical: baseUrl,
    types: { "text/plain": `${baseUrl}/llms.txt` },
  },
  openGraph: {
    title: "Kimbo - Make Your Videos Discoverable by AI",
    description:
      "Turn videos into structured, crawlable pages that AI search engines can cite. Get discovered by ChatGPT, Perplexity, Claude, and more.",
    url: baseUrl,
    siteName: "Kimbo",
    images: [
      {
        url: `${baseUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Kimbo - Make Your Videos Discoverable by AI",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Kimbo - Make Your Videos Discoverable by AI",
    description:
      "Turn videos into structured, crawlable pages that AI search engines can cite.",
    images: [`${baseUrl}/og-image.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${baseUrl}/#organization`,
      name: "Kimbo",
      url: baseUrl,
      logo: {
        "@type": "ImageObject",
        url: `${baseUrl}/kimbo_logo.webp`,
      },
      description:
        "Turn videos into AI-readable pages. Kimbo creates structured hybrid pages so your content gets cited by ChatGPT, Perplexity, Claude, and other AI search engines.",
    },
    {
      "@type": "WebSite",
      "@id": `${baseUrl}/#website`,
      url: baseUrl,
      name: "Kimbo",
      description:
        "Turn videos into AI-readable pages. Get discovered and cited by ChatGPT, Perplexity, Claude, and other AI search engines.",
      publisher: {
        "@id": `${baseUrl}/#organization`,
      },
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${baseUrl}/#application`,
      name: "Kimbo",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      url: baseUrl,
      description:
        "Turn YouTube videos into structured, AI-readable pages optimized for discovery by ChatGPT, Perplexity, Claude, and other AI search engines.",
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "EUR",
          description:
            "Unlimited video imports, AI-powered page generation, structured data, custom public URLs.",
        },
        {
          "@type": "Offer",
          name: "Pro",
          price: "9",
          priceCurrency: "EUR",
          priceSpecification: {
            "@type": "UnitPriceSpecification",
            price: "9",
            priceCurrency: "EUR",
            unitText: "MONTH",
          },
          description:
            "60 AI credits/month, AI-assisted editing, crawler analytics, priority support.",
        },
      ],
      provider: {
        "@id": `${baseUrl}/#organization`,
      },
    },
  ],
};

export default function HomePage() {
  const steps = [
    {
      icon: VideoCameraIcon,
      step: "01",
      title: "Import your video",
      description:
        "Paste a link or upload a file. Kimbo pulls the title, description, thumbnail, and captions automatically.",
    },
    {
      icon: SparkleIcon,
      step: "02",
      title: "Generate with AI",
      description:
        "One click turns your video into a structured page with summaries, steps, FAQs, and more.",
    },
    {
      icon: PencilSimpleLineIcon,
      step: "03",
      title: "Edit & publish",
      description:
        "Fine-tune every section. When it's ready, publish it to a public URL that crawlers can reach.",
    },
    {
      icon: ChartBarIcon,
      step: "04",
      title: "Track AI discovery",
      description:
        "See which AI bots visit your pages — ChatGPT, Perplexity, Claude, Google, and more.",
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="relative overflow-hidden">

        <div className="relative z-10 space-y-44 sm:space-y-62">
          {/* Hero */}
          <section className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="flex flex-col items-center justify-center text-center h-dvh">
              <h1 className="max-w-4xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Your videos deserve to be found by{" "}
                <LlmRotator />
              </h1>

              <p className="mt-6 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                AI search engines like ChatGPT, Perplexity, and Claude don&apos;t watch videos —
                they read pages. Kimbo turns your video content into structured, crawlable pages
                that AI systems can actually cite.
              </p>

              <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link href="/login">
                    Get started free
                    <ArrowRightIcon className="size-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <ScrollToCenterLink targetId="how-it-works">
                    How it works
                  </ScrollToCenterLink>
                </Button>
              </div>
            </div>
          </section>

          {/* The problem */}
          <section className="mx-auto max-w-5xl px-4 sm:px-6 -mt-44 sm:-mt-62">
            <div className="grid items-center gap-10 lg:grid-cols-2">
              <div>
                <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
                  The problem
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                  AI doesn&apos;t watch your videos. It skips them.
                </h2>
                <p className="mt-4 text-base leading-relaxed text-muted-foreground">
                  When someone asks ChatGPT or Perplexity a question your video answers, your
                  content is invisible. There&apos;s no text, no structure, no metadata for AI to
                  parse. You created the knowledge — but AI can&apos;t access it.
                </p>
              </div>

              <div className="relative overflow-hidden rounded-2xl border border-border/50">
                {/* Background gradient that merges destructive → primary */}
                <div className="absolute inset-0 bg-linear-to-b from-destructive/5 via-transparent to-primary/5" />

                {/* Vertical connector line */}
                <div className="animate-gradient-flow absolute left-10 top-19 bottom-19 w-px" />

                <div className="relative p-5">
                  <span className="absolute right-3 top-3 rounded-full bg-destructive/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-destructive">
                    Before
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="relative z-10 rounded-xl bg-destructive/10 p-2.5 text-destructive">
                      <VideoCameraIcon className="size-5" />
                    </div>
                    <div>
                      <p className="font-medium">Raw video</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Locked inside a player. No text, no structure, invisible to LLMs.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="relative flex items-center justify-center py-2">
                  <div className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-background">
                    <ArrowRightIcon className="size-3.5 rotate-90 text-muted-foreground" weight="bold" />
                  </div>
                </div>

                <div className="relative p-5">
                  <span className="absolute right-3 top-3 rounded-full bg-primary/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                    After
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="relative z-10 rounded-xl bg-primary/10 p-2.5 text-primary">
                      <GlobeIcon className="size-5" />
                    </div>
                    <div>
                      <p className="font-medium">Kimbo hybrid page</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        Structured, crawlable, and citable by every AI search engine.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* What a hybrid page contains */}
          <section className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
                What you get
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Every video becomes a rich, structured page
              </h2>
              <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground">
                Kimbo generates content blocks that AI systems are designed to read. Each section is
                independently crawlable and citable.
              </p>
            </div>

            <PageBlocksGrid />

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Plus tools, constraints, troubleshooting, chapters, and custom sections.
            </p>
          </section>

          {/* How it works */}
          <section
            id="how-it-works"
            className="mx-auto max-w-5xl px-4 sm:px-6"
          >
            <div className="text-center">
              <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
                How it works
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                From video to AI-cited page in minutes
              </h2>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, i) => (
                <AnimatedStepCard key={step.title} index={i}>
                  <Card className="h-full border-border/70 bg-card/80 backdrop-blur">
                    <CardHeader>
                      <div className="flex items-center justify-between gap-4">
                        <div className="rounded-xl bg-primary/10 p-3 text-primary">
                          <step.icon className="size-5" />
                        </div>
                        <span className="text-xs font-semibold tracking-widest text-muted-foreground">
                          {step.step}
                        </span>
                      </div>
                      <CardTitle className="text-base">{step.title}</CardTitle>
                      <CardDescription>{step.description}</CardDescription>
                    </CardHeader>
                  </Card>
                </AnimatedStepCard>
              ))}
            </div>
          </section>

          {/* Features grid */}
          <section className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
                Features
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Everything you need for AI discoverability
              </h2>
            </div>
            <FeaturesGrid />
          </section>

          {/* Who it's for */}
          <section className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="text-center">
              <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">
                Built for
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                Video creators who want to be cited, not just watched
              </h2>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              {[
                {
                  icon: CursorClickIcon,
                  title: "Tutorial creators",
                  description:
                    "Turn how-to videos into step-by-step pages that AI recommends as answers.",
                },
                {
                  icon: GlobeIcon,
                  title: "Educators & coaches",
                  description:
                    "Make course content searchable and citable across every AI search engine.",
                },
                {
                  icon: ChartBarIcon,
                  title: "Growth-focused creators",
                  description:
                    "Reach new audiences through AI search — where 40% of knowledge queries now start.",
                },
              ].map((persona) => (
                <Card
                  key={persona.title}
                  className="border-border/70 bg-card/80 backdrop-blur"
                >
                  <CardHeader>
                    <div className="rounded-xl bg-primary/10 p-3 text-primary w-fit">
                      <persona.icon className="size-5" />
                    </div>
                    <CardTitle className="text-base">{persona.title}</CardTitle>
                    <CardDescription>{persona.description}</CardDescription>
                  </CardHeader>
                </Card>
              ))}
            </div>
          </section>

          {/* Final CTA */}
          <section className="mx-auto max-w-5xl px-4 text-center sm:px-6 mb-44 sm:mb-62">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Stop being invisible to AI search.
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-base text-muted-foreground">
              Create your first hybrid page in minutes — free, no credit card required.
            </p>
            <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
              <Button asChild size="lg">
                <Link href="/login">
                  Start for free
                  <ArrowRightIcon className="size-4" />
                </Link>
              </Button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
