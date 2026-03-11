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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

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
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Billing</h1>
        <p className="mt-1 text-sm text-muted-foreground sm:text-base">
          Manage your subscription and AI usage limits.
        </p>
      </div>

      {params?.checkout === "success" ? (
        <div
          role="alert"
          className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm text-emerald-700 dark:text-emerald-300"
        >
          Your upgrade is being processed. Subscription status updates in a few seconds.
        </div>
      ) : null}

      {params?.checkout === "cancel" ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-3 text-sm text-amber-700 dark:text-amber-300"
        >
          Checkout canceled. Your plan has not changed.
        </div>
      ) : null}

      {params?.billing_error === "missing_customer" ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/20 bg-destructive/10 p-3 text-sm text-destructive"
        >
          No Stripe customer record found for your account. Start checkout first to create one.
        </div>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-2">
        <Card className="border-border/70 bg-card/80 backdrop-blur">
          <CardHeader className="pb-3">
            <p className="text-sm text-muted-foreground">Current plan</p>
            <CardTitle className="text-2xl">{currentPlan.name}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">${currentPlan.priceMonthlyUsd}/month</p>
            {subscription?.status ? (
              <p className="text-sm text-foreground/80">
                Subscription status: <span className="font-medium">{subscription.status}</span>
              </p>
            ) : null}
            {periodEndLabel ? (
              <p className="text-sm text-muted-foreground">
                {isPro ? "Current period ends" : "Free period resets"} on {periodEndLabel}.
              </p>
            ) : null}
          </CardContent>
        </Card>

        <Card className="border-border/70 bg-card/80 backdrop-blur">
          <CardHeader className="pb-3">
            <p className="text-sm text-muted-foreground">AI credits</p>
            <CardTitle className="text-2xl">
              {quota ? `${quota.creditsUsed}/${quota.creditsLimit}` : "Unavailable"}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {quota ? (
              <>
                <progress className="progress w-full" value={usagePercent} max={100} />
                <p className="text-sm text-muted-foreground">
                  {quota.creditsRemaining} credits left. Rate limit: {quota.rpmLimit} requests/min.
                </p>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                Usage data is temporarily unavailable.
              </p>
            )}
          </CardContent>
        </Card>
      </section>

      <Card className="border-border/70 bg-card/80 backdrop-blur">
        <CardContent className="space-y-4 p-6">
          {!isPro ? (
            <>
              <p className="text-sm text-foreground/80">
                Upgrade to Pro for {BILLING_PLANS.pro.creditsPerPeriod} monthly AI credits and{" "}
                {BILLING_PLANS.pro.requestsPerMinute} requests/min rate limit.
              </p>
              <form action={createProCheckoutSession}>
                <Button type="submit" className="w-full sm:w-auto">
                  Upgrade to Pro (${BILLING_PLANS.pro.priceMonthlyUsd}/mo)
                </Button>
              </form>
            </>
          ) : (
            <>
              <p className="text-sm text-foreground/80">
                Manage payment methods, invoices, and cancellation from Stripe.
              </p>
              <form action={createBillingPortalSession}>
                <Button type="submit" variant="outline" className="w-full sm:w-auto">
                  Manage Subscription
                </Button>
              </form>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
