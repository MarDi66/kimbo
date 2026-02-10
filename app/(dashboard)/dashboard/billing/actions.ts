"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStripeClient } from "@/lib/stripe/stripe";
import { mapStripeSubscriptionToRow } from "@/lib/billing/stripe-subscription";

function getAppUrl() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (!appUrl) {
    throw new Error("Missing NEXT_PUBLIC_APP_URL");
  }
  return appUrl.replace(/\/$/, "");
}

async function getOrCreateStripeCustomer(input: {
  userId: string;
  email: string | undefined;
}): Promise<string> {
  const admin = createAdminClient();
  const stripe = getStripeClient();

  const { data: existingCustomer } = await admin
    .from("billing_customers")
    .select("stripe_customer_id")
    .eq("user_id", input.userId)
    .maybeSingle<{ stripe_customer_id: string }>();

  if (existingCustomer?.stripe_customer_id) {
    return existingCustomer.stripe_customer_id;
  }

  const { data: profile } = await admin
    .from("profiles")
    .select("display_name, username")
    .eq("id", input.userId)
    .maybeSingle<{ display_name: string | null; username: string }>();

  const customer = await stripe.customers.create({
    email: input.email,
    name: profile?.display_name || profile?.username || undefined,
    metadata: {
      supabase_user_id: input.userId,
    },
  });

  const { error: upsertError } = await admin.from("billing_customers").upsert(
    {
      user_id: input.userId,
      stripe_customer_id: customer.id,
      updated_at: new Date().toISOString(),
    } as never,
    { onConflict: "user_id" },
  );

  if (upsertError) {
    throw new Error(`Failed to persist Stripe customer: ${upsertError.message}`);
  }

  return customer.id;
}

export async function createProCheckoutSession() {
  const supabase = await createClient();
  const stripe = getStripeClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const priceId = process.env.STRIPE_PRICE_ID_PRO;
  if (!priceId) {
    throw new Error("Missing STRIPE_PRICE_ID_PRO");
  }

  const customerId = await getOrCreateStripeCustomer({
    userId: user.id,
    email: user.email ?? undefined,
  });
  const appUrl = getAppUrl();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    allow_promotion_codes: true,
    success_url: `${appUrl}/dashboard/billing?checkout=success`,
    cancel_url: `${appUrl}/dashboard/billing?checkout=cancel`,
    client_reference_id: user.id,
    metadata: {
      supabase_user_id: user.id,
    },
    subscription_data: {
      metadata: {
        supabase_user_id: user.id,
      },
    },
  });

  if (session.subscription && typeof session.subscription === "string") {
    const subscription = await stripe.subscriptions.retrieve(session.subscription);
    const { error: upsertSubscriptionError } = await createAdminClient()
      .from("billing_subscriptions")
      .upsert(
        {
          ...mapStripeSubscriptionToRow({
            subscription,
            userId: user.id,
          }),
          updated_at: new Date().toISOString(),
        } as never,
        { onConflict: "stripe_subscription_id" },
      );

    if (upsertSubscriptionError) {
      console.error(
        "Failed to persist subscription immediately after checkout:",
        upsertSubscriptionError,
      );
    }
  }

  if (!session.url) {
    throw new Error("Failed to create checkout session URL");
  }

  redirect(session.url);
}

export async function createBillingPortalSession() {
  const supabase = await createClient();
  const stripe = getStripeClient();
  const admin = createAdminClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: customer } = await admin
    .from("billing_customers")
    .select("stripe_customer_id")
    .eq("user_id", user.id)
    .maybeSingle<{ stripe_customer_id: string }>();

  if (!customer?.stripe_customer_id) {
    redirect("/dashboard/billing?billing_error=missing_customer");
  }

  const appUrl = getAppUrl();
  const session = await stripe.billingPortal.sessions.create({
    customer: customer.stripe_customer_id,
    return_url: `${appUrl}/dashboard/billing`,
  });

  redirect(session.url);
}
