import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";

const baseUrl = process.env.NEXT_PUBLIC_APP_URL;

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Start free or upgrade to Kimbo Pro for €9/month — 60 AI credits, AI-assisted editing, crawler analytics, and more.",
  alternates: {
    canonical: `${baseUrl}/pricing`,
  },
  openGraph: {
    title: "Pricing",
    description:
      "Start free or upgrade to Kimbo Pro for €9/month — 60 AI credits, AI-assisted editing, crawler analytics, and more.",
    url: `${baseUrl}/pricing`,
    siteName: "Kimbo",
    type: "website",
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

export default function PricingPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${baseUrl}/pricing`,
    url: `${baseUrl}/pricing`,
    name: "Pricing",
    description:
      "Start free or upgrade to Kimbo Pro for €9/month — 60 AI credits, AI-assisted editing, crawler analytics, and more.",
    isPartOf: {
      "@type": "WebSite",
      "@id": `${baseUrl}/#website`,
    },
    mainEntity: {
      "@type": "SoftwareApplication",
      "@id": `${baseUrl}/#application`,
      name: "Kimbo",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Web",
      offers: [
        {
          "@type": "Offer",
          name: "Free",
          price: "0",
          priceCurrency: "EUR",
          description:
            "Unlimited video imports, AI-powered page generation, all content block types, Schema.org structured data, custom public URLs, full transcript support.",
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
            "Everything in Free plus 60 AI credits/month, AI-assisted editing, crawler analytics, 10 requests/min rate limit, priority support.",
        },
      ],
    },
  };

  const freeFeatures = [
    "Unlimited video imports",
    "AI-powered page generation",
    "All content block types",
    "Schema.org structured data",
    "Custom public URLs",
    "Full transcript support",
  ];

  const proFeatures = [
    "Everything in Free",
    "60 AI credits / month",
    "AI-assisted editing",
    "Crawler analytics",
    "10 requests/min rate limit",
    "Priority support",
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
    <section className="mx-auto max-w-5xl px-4 sm:px-6">
      <div className="flex min-h-dvh flex-col items-center justify-center py-32">
        <p className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-widest text-primary">
          Simple pricing
        </p>

        <h1 className="mt-6 text-center text-4xl font-semibold tracking-tight sm:text-5xl">
          Start free, grow with Pro
        </h1>

        <p className="mt-4 max-w-xl text-center text-base leading-relaxed text-muted-foreground sm:text-lg">
          Get started at no cost. Upgrade to Pro when you need AI credits and
          advanced features.
        </p>

        <div className="mt-12 grid w-full max-w-3xl gap-6 sm:grid-cols-2">
          {/* Free plan */}
          <div className="rounded-2xl border border-border/70 bg-card/80 p-8 backdrop-blur">
            <div className="text-center">
              <p className="text-sm font-medium text-muted-foreground">Free</p>
              <p className="mt-2 text-5xl font-semibold tracking-tight">€0</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Free forever
              </p>
            </div>

            <ul className="mt-8 space-y-3">
              {freeFeatures.map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-sm">
                  <CheckIcon
                    className="size-4 shrink-0 text-primary"
                    weight="bold"
                  />
                  {feature}
                </li>
              ))}
            </ul>

            <Button asChild variant="outline" size="lg" className="mt-8 w-full">
              <Link href="/login">
                Get started
                <ArrowRightIcon className="size-4" />
              </Link>
            </Button>
          </div>

          {/* Pro plan */}
          <div className="relative rounded-2xl border border-primary/10 bg-card/80 p-8 backdrop-blur">
            <div className="pointer-events-none absolute -inset-px rounded-[inherit] border border-transparent [mask-clip:padding-box,border-box] mask-intersect mask-[linear-gradient(transparent,transparent),linear-gradient(#000,#000)]">
              <div className="absolute aspect-square w-15 rounded-full bg-primary blur-sm animate-[border-travel_10s_linear_infinite] [offset-path:rect(0_auto_auto_0_round_16px)] [offset-rotate:0deg]" />
            </div>
            <div className="relative z-10">
              <div className="text-center">
                <p className="text-sm font-medium text-primary">Pro</p>
                <p className="mt-2 text-5xl font-semibold tracking-tight">
                  €9
                </p>
                <p className="mt-1 text-sm text-muted-foreground">per month</p>
              </div>

              <ul className="mt-8 space-y-3">
                {proFeatures.map((feature) => (
                  <li
                    key={feature}
                    className="flex items-center gap-3 text-sm"
                  >
                    <CheckIcon
                      className="size-4 shrink-0 text-primary"
                      weight="bold"
                    />
                    {feature}
                  </li>
                ))}
              </ul>

              <Button asChild size="lg" className="mt-8 w-full">
                <Link href="/login">
                  Upgrade to Pro
                  <ArrowRightIcon className="size-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
    </>
  );
}
