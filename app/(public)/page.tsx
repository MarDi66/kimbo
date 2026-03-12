import Link from "next/link";
import {
  ChartBarIcon,
  FileTextIcon,
  PlayCircleIcon,
  RocketIcon,
  SparkleIcon,
  VideoCameraIcon,
} from "@phosphor-icons/react/ssr";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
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
        url: `${process.env.NEXT_PUBLIC_APP_URL}/kimbo-logo.webp`,
      },
      description:
        "Make your videos discoverable by AI search engines. Kimbo turns each video into a structured hybrid page with metadata, transcript context, and crawlable sections built for discovery.",
    },
    {
      "@type": "WebSite",
      "@id": `${process.env.NEXT_PUBLIC_APP_URL}/#website`,
      url: process.env.NEXT_PUBLIC_APP_URL,
      name: "Kimbo",
      description:
        "Create AI-optimized mirror pages for your YouTube videos. Get discovered and cited by ChatGPT, Claude, Perplexity, and other AI search engines.",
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
      title: "Import your video",
      description: "Pull in metadata, captions status, and source details from YouTube.",
    },
    {
      icon: SparkleIcon,
      title: "Generate the hybrid page",
      description: "Turn the video into structured text that search crawlers and LLMs can cite.",
    },
    {
      icon: ChartBarIcon,
      title: "Track discovery",
      description: "Measure crawler traffic and see which pages are being revisited over time.",
    },
  ];

  const stats = [
    { label: "Video-first workflow", value: "1 URL" },
    { label: "Structured output", value: "JSON-LD" },
    { label: "LLM-friendly", value: "Searchable" },
    { label: "Ongoing feedback", value: "Analytics" },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    <div className="relative overflow-hidden">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 left-1/2 h-128 w-lg -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />
        <div className="absolute right-0 top-1/3 h-88 w-88 translate-x-1/2 rounded-full bg-muted blur-3xl" />
      </div>

      <div className="relative z-10">
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-16 sm:px-6 sm:pb-20 sm:pt-24">
          <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(22rem,0.85fr)]">
            <div>
              <Badge variant="secondary" className="gap-2 bg-background/80 backdrop-blur">
                <RocketIcon className="size-3.5" weight="duotone" />
                Make your videos discoverable in AI search
              </Badge>

              <h1 className="mt-6 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
                Publish once. Give search engines and LLMs a page they can actually read.
              </h1>

              <p className="mt-5 max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg">
                Kimbo turns each video into a structured hybrid page with metadata, transcript
                context, and crawlable sections built for discovery.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg" className="sm:w-auto">
                  <Link href="/login">Start for free</Link>
                </Button>
                <Button asChild variant="outline" size="lg" className="sm:w-auto">
                  <Link href="#how-it-works">See how it works</Link>
                </Button>
              </div>
            </div>

            <Card className="border-border/70 bg-card/80 shadow-xl backdrop-blur">
              <CardHeader className="space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-muted-foreground">Hybrid page preview</p>
                    <CardTitle className="mt-1 text-2xl">AI-readable by default</CardTitle>
                  </div>
                  <div className="rounded-xl border border-border bg-background p-3">
                    <PlayCircleIcon className="size-8 text-primary" weight="duotone" />
                  </div>
                </div>
                <CardDescription>
                  Each page ships with structured content blocks, metadata, and transcript context
                  tuned for indexing and citation.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="rounded-2xl border border-border bg-background p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-primary/10 p-2 text-primary">
                      <FileTextIcon className="size-5" weight="duotone" />
                    </div>
                    <div>
                      <p className="text-sm font-medium">Readable mirror page</p>
                      <p className="text-sm text-muted-foreground">
                        Headings, summaries, steps, FAQs, and transcript sections.
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {stats.map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-border bg-background px-4 py-3"
                    >
                      <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
                        {stat.label}
                      </p>
                      <p className="mt-2 text-xl font-semibold tracking-tight">{stat.value}</p>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        <section id="how-it-works" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-8 max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              A shippable workflow for video discoverability
            </h2>
            <p className="mt-3 text-base text-muted-foreground sm:text-lg">
              From video import to crawler analytics, the UI is built around one repeatable loop.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {steps.map((step, index) => (
              <Card key={step.title} className="border-border/70 bg-card/80 backdrop-blur">
                <CardHeader>
                  <div className="flex items-center justify-between gap-4">
                    <div className="rounded-2xl bg-primary/10 p-3 text-primary">
                      <step.icon className="size-6" weight="duotone" />
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">
                      0{index + 1}
                    </span>
                  </div>
                  <CardTitle>{step.title}</CardTitle>
                  <CardDescription>{step.description}</CardDescription>
                </CardHeader>
              </Card>
            ))}
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
          <Card className="overflow-hidden border-border/70 bg-card/85 shadow-lg backdrop-blur">
            <CardContent className="grid gap-8 p-6 sm:p-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
              <div>
                <p className="text-sm font-medium uppercase tracking-[0.24em] text-muted-foreground">
                  Why Kimbo
                </p>
                <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
                  AI systems do not watch videos. They parse pages.
                </h2>
                <p className="mt-4 max-w-2xl text-base leading-7 text-muted-foreground">
                  Kimbo bridges that gap with clean metadata, structured sections, and a public page
                  designed to be indexed, cited, and revisited.
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {stats.map((stat) => (
                  <div
                    key={stat.label}
                    className="min-w-40 rounded-2xl border border-border bg-background px-4 py-3"
                  >
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="mt-2 text-2xl font-semibold tracking-tight text-primary">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </section>

        <section className="mx-auto max-w-6xl px-4 pb-20 pt-6 text-center sm:px-6 sm:pb-24">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Start turning each upload into a discoverable knowledge page.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Connect YouTube, import a video, and publish a page that works for both humans and AI
            systems.
          </p>
          <div className="mt-8 flex justify-center">
            <Button asChild size="lg">
              <Link href="/login">Create your first page</Link>
            </Button>
          </div>
        </section>
      </div>
    </div>
    </>
  );
}
