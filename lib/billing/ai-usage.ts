import "server-only";

import type { LanguageModelUsage } from "ai";
import { createAdminClient } from "@/lib/supabase/admin";
import { BILLING_DEFAULT_PLAN_ID, type BillingPlanId } from "@/lib/billing/plans";

type QuotaRpcRow = {
  plan_id: string;
  period_start: string;
  period_end: string;
  credits_limit: number;
  credits_used: number;
  credits_remaining: number;
  rpm_limit: number;
  rpm_used: number;
  rpm_remaining: number;
  minute_reset_at: string;
};

type ConsumeRpcRow = QuotaRpcRow & {
  allowed: boolean;
  deny_reason: string | null;
};

const AI_CREDITS_BYPASS_EMAILS = new Set(["yohann.mtfpro@gmail.com"]);

export type AiQuotaSnapshot = {
  planId: BillingPlanId;
  periodStart: string;
  periodEnd: string;
  creditsLimit: number;
  creditsUsed: number;
  creditsRemaining: number;
  rpmLimit: number;
  rpmUsed: number;
  rpmRemaining: number;
  minuteResetAt: string;
};

export type AiConsumeResult = AiQuotaSnapshot & {
  allowed: boolean;
  denyReason: "quota_exceeded" | "rate_limited" | null;
};

function normalizePlanId(rawPlanId: string): BillingPlanId {
  return rawPlanId === "pro" ? "pro" : BILLING_DEFAULT_PLAN_ID;
}

function toSnapshot(row: QuotaRpcRow): AiQuotaSnapshot {
  return {
    planId: normalizePlanId(row.plan_id),
    periodStart: row.period_start,
    periodEnd: row.period_end,
    creditsLimit: row.credits_limit,
    creditsUsed: row.credits_used,
    creditsRemaining: row.credits_remaining,
    rpmLimit: row.rpm_limit,
    rpmUsed: row.rpm_used,
    rpmRemaining: row.rpm_remaining,
    minuteResetAt: row.minute_reset_at,
  };
}

function firstRow<T>(value: T[] | T | null): T | null {
  if (Array.isArray(value)) {
    return value[0] ?? null;
  }
  return value;
}

async function shouldBypassAiCredits(userId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);

  if (error) {
    throw new Error(`Failed to load user for AI quota bypass: ${error.message}`);
  }

  const email = data.user?.email?.trim().toLowerCase();
  return email ? AI_CREDITS_BYPASS_EMAILS.has(email) : false;
}

function withCreditBypass(snapshot: AiQuotaSnapshot): AiQuotaSnapshot {
  const creditsLimit = Math.max(snapshot.creditsLimit, snapshot.creditsUsed + 1);
  const creditsRemaining = Math.max(snapshot.creditsRemaining, 1);

  return {
    ...snapshot,
    creditsLimit,
    creditsRemaining,
  };
}

export async function getAiQuotaSnapshot(userId: string): Promise<AiQuotaSnapshot> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("billing_get_ai_quota", {
    p_user_id: userId,
  });

  if (error) {
    throw new Error(`Failed to load AI quota: ${error.message}`);
  }

  const row = firstRow(data as QuotaRpcRow[] | QuotaRpcRow | null);
  if (!row) {
    throw new Error("Billing quota response is empty");
  }

  const snapshot = toSnapshot(row);
  const bypassCredits = await shouldBypassAiCredits(userId);

  return bypassCredits ? withCreditBypass(snapshot) : snapshot;
}

export async function consumeAiQuota(input: {
  userId: string;
  action: string;
  credits: number;
  requests: number;
}): Promise<AiConsumeResult> {
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("billing_consume_ai", {
    p_user_id: input.userId,
    p_action: input.action,
    p_credits: input.credits,
    p_requests: input.requests,
  });

  if (error) {
    throw new Error(`Failed to consume AI quota: ${error.message}`);
  }

  const row = firstRow(data as ConsumeRpcRow[] | ConsumeRpcRow | null);
  if (!row) {
    throw new Error("Billing consume response is empty");
  }

  const snapshot = toSnapshot(row);
  const denyReason =
    row.deny_reason === "quota_exceeded" || row.deny_reason === "rate_limited"
      ? row.deny_reason
      : null;
  const bypassCredits = await shouldBypassAiCredits(input.userId);

  if (bypassCredits && denyReason === "quota_exceeded") {
    return {
      ...withCreditBypass(snapshot),
      allowed: true,
      denyReason: null,
    };
  }

  return {
    ...snapshot,
    allowed: Boolean(row.allowed),
    denyReason,
  };
}

export async function addAiTokenUsage(input: {
  userId: string;
  periodStart: string;
  usage: LanguageModelUsage | undefined;
}): Promise<void> {
  if (!input.usage) {
    return;
  }

  const admin = createAdminClient();
  const { error } = await admin.rpc("billing_add_ai_tokens", {
    p_user_id: input.userId,
    p_period_start: input.periodStart,
    p_input_tokens: input.usage.inputTokens ?? 0,
    p_output_tokens: input.usage.outputTokens ?? 0,
    p_total_tokens: input.usage.totalTokens ?? 0,
  });

  if (error) {
    throw new Error(`Failed to save AI token usage: ${error.message}`);
  }
}
