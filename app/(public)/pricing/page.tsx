import Link from "next/link";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { BILLING_PLANS } from "@/lib/billing/plans";

export const metadata: Metadata = {
  title: "Pricing | Kimbo",
  description: "Simple pricing for AI-powered hybrid video pages.",
};

export default async function PricingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const paidCtaHref = user ? "/dashboard/billing" : "/login";

  return (
    <section className="mx-auto max-w-6xl px-4 py-14 sm:py-20">
      <div className="mx-auto max-w-2xl text-center">
        <h1 className="text-3xl font-bold text-base-content sm:text-4xl">
          Simple pricing
        </h1>
        <p className="mt-3 text-sm text-base-content/70 sm:text-base">
          Start free, then upgrade when you need more monthly AI credits.
        </p>
      </div>

      <div className="mt-8 grid gap-4 sm:mt-10 sm:grid-cols-2 sm:gap-6">
        <article className="card card-border border-base-300/60 bg-base-100">
          <div className="card-body gap-4">
            <div>
              <h2 className="card-title text-xl">{BILLING_PLANS.free.name}</h2>
              <p className="mt-1 text-sm text-base-content/70">
                Build and publish with low-cost AI access.
              </p>
            </div>

            <p className="text-3xl font-bold text-base-content">$0</p>
            <ul className="space-y-2 text-sm text-base-content/80">
              <li>{BILLING_PLANS.free.creditsPerPeriod} AI credits / month</li>
              <li>{BILLING_PLANS.free.requestsPerMinute} AI requests / minute</li>
              <li>Unlimited manual editing</li>
            </ul>

            <Link href="/login" className="btn btn-outline mt-2">
              Start Free
            </Link>
          </div>
        </article>

        <article className="card card-border border-primary/40 bg-base-100">
          <div className="card-body gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="card-title text-xl">{BILLING_PLANS.pro.name}</h2>
                <p className="mt-1 text-sm text-base-content/70">
                  More credits for active creators.
                </p>
              </div>
              <span className="badge badge-primary">Most popular</span>
            </div>

            <p className="text-3xl font-bold text-base-content">
              ${BILLING_PLANS.pro.priceMonthlyUsd}
              <span className="text-base font-medium text-base-content/70">/mo</span>
            </p>
            <ul className="space-y-2 text-sm text-base-content/80">
              <li>{BILLING_PLANS.pro.creditsPerPeriod} AI credits / month</li>
              <li>{BILLING_PLANS.pro.requestsPerMinute} AI requests / minute</li>
              <li>Stripe billing portal + self-serve cancel</li>
            </ul>

            <Link href={paidCtaHref} className="btn btn-primary mt-2">
              Upgrade to Pro
            </Link>
          </div>
        </article>
      </div>
    </section>
  );
}
