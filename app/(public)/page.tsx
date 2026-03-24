import Link from "next/link";
import {
  ArrowRightIcon,
  ArticleIcon,
  ChartBarIcon,
  CheckCircleIcon,
  CodeIcon,
  CursorClickIcon,
  EyeIcon,
  GlobeIcon,
  LightningIcon,
  ListChecksIcon,
  MagnifyingGlassIcon,
  PencilSimpleLineIcon,
  QuestionIcon,
  RobotIcon,
  SparkleIcon,
  StackIcon,
  TextAlignLeftIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react/ssr";
import { LlmRotator } from "@/components/site/llm-rotator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${process.env.NEXT_PUBLIC_APP_URL}/#organization`,
      name: "Kimbo",
      url: process.env.NEXT_PUBLIC_APP_URL,
      logo: {
        "@type": "ImageObject",
        url: `${process.env.NEXT_PUBLIC_APP_URL}/kimbo_logo.webp`,
      },
      description:
        "Turn YouTube videos into AI-readable pages. Kimbo creates structured hybrid pages so your content gets cited by ChatGPT, Perplexity, Claude, and other AI search engines.",
    },
    {
      "@type": "WebSite",
      "@id": `${process.env.NEXT_PUBLIC_APP_URL}/#website`,
      url: process.env.NEXT_PUBLIC_APP_URL,
      name: "Kimbo",
      description:
        "Turn YouTube videos into AI-readable pages. Get discovered and cited by ChatGPT, Perplexity, Claude, and other AI search engines.",
      publisher: {
        "@id": `${process.env.NEXT_PUBLIC_APP_URL}/#organization`,
      },
    },
  ],
};

export default function HomePage() {
  const steps = [
    {
      icon: VideoCameraIcon,
      step: "01",
      title: "Paste a YouTube URL",
      description:
        "Import any video. Kimbo pulls the title, description, thumbnail, and captions automatically.",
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

  const features = [
    {
      icon: StackIcon,
      title: "Structured sections",
      description:
        "Summaries, key takeaways, step-by-step guides, FAQs, checklists, tools, and troubleshooting — all generated from your video.",
    },
    {
      icon: CodeIcon,
      title: "Schema.org markup",
      description:
        "Every page includes JSON-LD structured data (VideoObject, HowTo, FAQPage) so search engines understand your content.",
    },
    {
      icon: RobotIcon,
      title: "Built for AI crawlers",
      description:
        "Pages are optimized for GPTBot, ClaudeBot, PerplexityBot, Google-Extended, and other LLM crawlers.",
    },
    {
      icon: TextAlignLeftIcon,
      title: "Full transcript",
      description:
        "Upload or auto-import captions. The transcript is parsed, indexed, and available as a citable source for AI.",
    },
    {
      icon: SparkleIcon,
      title: "AI-powered editing",
      description:
        "Refine any section with natural language prompts. Ask AI to rewrite, shorten, expand, or reformat your content.",
    },
    {
      icon: EyeIcon,
      title: "Crawler analytics",
      description:
        "Track visits from AI bots over time. See which pages get crawled most and how often they're re-indexed.",
    },
  ];

  const pageBlocks = [
    { icon: ArticleIcon, label: "Introduction" },
    { icon: LightningIcon, label: "Key Takeaways" },
    { icon: ListChecksIcon, label: "Steps" },
    { icon: QuestionIcon, label: "FAQ" },
    { icon: CheckCircleIcon, label: "Checklist" },
    { icon: TextAlignLeftIcon, label: "Transcript" },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <div className="relative overflow-hidden">
        {/* Background effects */}
        {/* <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 left-1/2 h-128 w-lg -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
          <div className="absolute right-0 top-1/3 h-88 w-88 translate-x-1/2 rounded-full bg-muted blur-3xl" />
        </div> */}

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
                they read pages. Kimbo turns your YouTube content into structured, crawlable pages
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
                  <Link href="#how-it-works">How it works</Link>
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
                <div className="absolute left-10 top-19 bottom-19 w-px bg-linear-to-b from-destructive/20 via-border to-primary/20" />

                <div className="relative p-5">
                  <span className="absolute right-3 top-3 rounded-full bg-destructive/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-destructive">
                    Before
                  </span>
                  <div className="flex items-center gap-3">
                    <div className="relative z-10 rounded-xl bg-destructive/10 p-2.5 text-destructive">
                      <VideoCameraIcon className="size-5" weight="duotone" />
                    </div>
                    <div>
                      <p className="font-medium">Raw YouTube video</p>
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
                      <GlobeIcon className="size-5" weight="duotone" />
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

            <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {pageBlocks.map((block) => (
                <div
                  key={block.label}
                  className="flex items-center gap-3 rounded-xl border border-border bg-card/80 px-4 py-3.5 backdrop-blur"
                >
                  <div className="rounded-lg bg-primary/10 p-2 text-primary">
                    <block.icon className="size-4" weight="duotone" />
                  </div>
                  <span className="text-sm font-medium">{block.label}</span>
                </div>
              ))}
            </div>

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
                From YouTube link to AI-cited page in minutes
              </h2>
            </div>

            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step) => (
                <Card key={step.title} className="border-border/70 bg-card/80 backdrop-blur">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-4">
                      <div className="rounded-xl bg-primary/10 p-3 text-primary">
                        <step.icon className="size-5" weight="duotone" />
                      </div>
                      <span className="text-xs font-semibold tracking-widest text-muted-foreground">
                        {step.step}
                      </span>
                    </div>
                    <CardTitle className="text-base">{step.title}</CardTitle>
                    <CardDescription>{step.description}</CardDescription>
                  </CardHeader>
                </Card>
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

            <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((feature) => (
                <div key={feature.title} className="space-y-3">
                  <div className="inline-flex rounded-xl bg-primary/10 p-3 text-primary">
                    <feature.icon className="size-5" weight="duotone" />
                  </div>
                  <h3 className="text-base font-semibold">{feature.title}</h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {feature.description}
                  </p>
                </div>
              ))}
            </div>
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
                    "Make course content searchable and citable beyond the YouTube ecosystem.",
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
                      <persona.icon className="size-5" weight="duotone" />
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
