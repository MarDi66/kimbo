export const BILLING_PLANS = {
  free: {
    id: "free",
    name: "Free",
    priceMonthlyUsd: 0,
    creditsPerPeriod: 5,
    requestsPerMinute: 2,
  },
  pro: {
    id: "pro",
    name: "Pro",
    priceMonthlyUsd: 9,
    creditsPerPeriod: 60,
    requestsPerMinute: 10,
  },
} as const;

export type BillingPlanId = keyof typeof BILLING_PLANS;

export const BILLING_DEFAULT_PLAN_ID: BillingPlanId = "free";
