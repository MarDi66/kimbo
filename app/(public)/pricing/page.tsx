import Link from "next/link";
import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/components/ui/button";

export const metadata = {
  title: "Pricing - Kimbo",
  description:
    "Kimbo is in early access and completely free. Use all features with no limits — no credit card required.",
};

export default function PricingPage() {
  const features = [
    "Unlimited video imports",
    "AI-powered page generation",
    "All content block types",
    "Schema.org structured data",
    "Crawler analytics",
    "AI-assisted editing",
    "Custom public URLs",
    "Full transcript support",
  ];

  return (
    <section className="mx-auto max-w-3xl px-4 sm:px-6">
      <div className="flex min-h-dvh flex-col items-center justify-center py-32">
        <p className="rounded-full border border-primary/20 bg-primary/10 px-3 py-1 text-xs font-medium uppercase tracking-widest text-primary">
          Early access
        </p>

        <h1 className="mt-6 text-center text-4xl font-semibold tracking-tight sm:text-5xl">
          Free while we build
        </h1>

        <p className="mt-4 max-w-xl text-center text-base leading-relaxed text-muted-foreground sm:text-lg">
          Kimbo is in early access. Every feature is completely free — no credit
          card, no limits, no catch.
        </p>

        <div className="mt-12 w-full max-w-md rounded-2xl border border-border/70 bg-card/80 p-8 backdrop-blur">
          <div className="text-center">
            <p className="text-sm font-medium text-muted-foreground">
              Current price
            </p>
            <p className="mt-2 text-5xl font-semibold tracking-tight">$0</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Free for all features
            </p>
          </div>

          <ul className="mt-8 space-y-3">
            {features.map((feature) => (
              <li key={feature} className="flex items-center gap-3 text-sm">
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
              Get started free
              <ArrowRightIcon className="size-4" />
            </Link>
          </Button>
        </div>

        <p className="mt-6 text-center text-sm text-muted-foreground">
          Paid plans will come later. Early users will be rewarded.
        </p>
      </div>
    </section>
  );
}
