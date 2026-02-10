import type Stripe from "stripe";

export type StripeSubscriptionRow = {
  user_id: string;
  stripe_subscription_id: string;
  stripe_price_id: string;
  status: string;
  current_period_start: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
};

function toIsoOrNull(unixSeconds: number | null | undefined) {
  if (unixSeconds == null) {
    return null;
  }
  return new Date(unixSeconds * 1000).toISOString();
}

function getSubscriptionPeriodBounds(subscription: Stripe.Subscription): {
  currentPeriodStart: number | null;
  currentPeriodEnd: number | null;
} {
  const items = subscription.items.data;
  if (items.length === 0) {
    return {
      currentPeriodStart: null,
      currentPeriodEnd: null,
    };
  }

  const periodStarts = items.map((item) => item.current_period_start);
  const periodEnds = items.map((item) => item.current_period_end);

  return {
    currentPeriodStart: Math.min(...periodStarts),
    currentPeriodEnd: Math.max(...periodEnds),
  };
}

export function mapStripeSubscriptionToRow(input: {
  subscription: Stripe.Subscription;
  userId: string;
}): StripeSubscriptionRow {
  const periodBounds = getSubscriptionPeriodBounds(input.subscription);

  return {
    user_id: input.userId,
    stripe_subscription_id: input.subscription.id,
    stripe_price_id: input.subscription.items.data[0]?.price.id || "unknown",
    status: input.subscription.status,
    current_period_start: toIsoOrNull(periodBounds.currentPeriodStart),
    current_period_end: toIsoOrNull(periodBounds.currentPeriodEnd),
    cancel_at_period_end: Boolean(input.subscription.cancel_at_period_end),
  };
}
