import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getAiQuotaSnapshot } from "@/lib/billing/ai-usage";
import { BILLING_PLANS } from "@/lib/billing/plans";
import type { BillingSubscription } from "@/types/database";
import {
  createBillingPortalSession,
  createProCheckoutSession,
} from "@/app/(dashboard)/dashboard/billing/actions";

export const metadata: Metadata = {
  title: "Billing | Kimbo",
  description: "Manage your Kimbo subscription and AI usage limits.",
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams?: Promise<{
    checkout?: string;
    billing_error?: string;
  }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: subscription } = await supabase
    .from("billing_subscriptions")
    .select("*")
    .eq("user_id", user.id)
    .order("current_period_end", { ascending: false })
    .maybeSingle<BillingSubscription>();

  const quota = await getAiQuotaSnapshot(user.id).catch((error) => {
    console.error("Failed to load billing quota snapshot:", error);
    return null;
  });

  const planId = quota?.planId || "free";
  const currentPlan = BILLING_PLANS[planId];
  const isPro = planId === "pro";
  const periodEndLabel = quota?.periodEnd
    ? new Date(quota.periodEnd).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : null;
  const usagePercent = quota
    ? Math.min(100, Math.round((quota.creditsUsed / Math.max(quota.creditsLimit, 1)) * 100))
    : 0;

  return (
    <div className="space-y-4 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold text-base-content sm:text-2xl">Billing</h1>
        <p className="mt-1 text-sm text-base-content/70 sm:text-base">
          Manage your subscription and AI usage limits.
        </p>
      </div>

      {params?.checkout === "success" && (
        <div role="alert" className="rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          Your upgrade is being processed. Subscription status updates in a few seconds.
        </div>
      )}
      {params?.checkout === "cancel" && (
        <div role="alert" className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-sm text-warning">
          Checkout canceled. Your plan has not changed.
        </div>
      )}
      {params?.billing_error === "missing_customer" && (
        <div role="alert" className="rounded-lg border border-error/30 bg-error/10 p-3 text-sm text-error">
          No Stripe customer record found for your account. Start checkout first to create one.
        </div>
      )}

      <section className="grid gap-4 lg:grid-cols-2">
        <article className="card card-border border-base-300/60 bg-base-100">
          <div className="card-body gap-3">
            <p className="text-sm text-base-content/70">Current plan</p>
            <p className="text-2xl font-bold text-base-content">{currentPlan.name}</p>
            <p className="text-sm text-base-content/70">
              ${currentPlan.priceMonthlyUsd}/month
            </p>
            {subscription?.status && (
              <p className="text-sm text-base-content/80">
                Subscription status:{" "}
                <span className="font-medium">{subscription.status}</span>
              </p>
            )}
            {periodEndLabel && (
              <p className="text-sm text-base-content/70">
                {isPro ? "Current period ends" : "Free period resets"} on {periodEndLabel}.
              </p>
            )}
          </div>
        </article>

        <article className="card card-border border-base-300/60 bg-base-100">
          <div className="card-body gap-4">
            <p className="text-sm text-base-content/70">AI credits</p>
            {quota ? (
              <>
                <p className="text-2xl font-bold text-base-content">
                  {quota.creditsUsed}/{quota.creditsLimit}
                </p>
                <progress
                  className="progress progress-primary w-full"
                  value={usagePercent}
                  max={100}
                />
                <p className="text-sm text-base-content/70">
                  {quota.creditsRemaining} credits left. Rate limit: {quota.rpmLimit} requests/min.
                </p>
              </>
            ) : (
              <p className="text-sm text-base-content/70">
                Usage data is temporarily unavailable.
              </p>
            )}
          </div>
        </article>
      </section>

      <section className="card card-border border-base-300/60 bg-base-100">
        <div className="card-body gap-4">
          {!isPro ? (
            <>
              <p className="text-sm text-base-content/80">
                Upgrade to Pro for {BILLING_PLANS.pro.creditsPerPeriod} monthly AI credits and{" "}
                {BILLING_PLANS.pro.requestsPerMinute} requests/min rate limit.
              </p>
              <form action={createProCheckoutSession}>
                <button type="submit" className="btn btn-primary w-full sm:w-auto">
                  Upgrade to Pro (${BILLING_PLANS.pro.priceMonthlyUsd}/mo)
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="text-sm text-base-content/80">
                Manage payment methods, invoices, and cancellation from Stripe.
              </p>
              <form action={createBillingPortalSession}>
                <button type="submit" className="btn w-full sm:w-auto">
                  Manage Subscription
                </button>
              </form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
