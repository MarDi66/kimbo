import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { createAdminClient } from "@/lib/supabase/admin";
import { mapStripeSubscriptionToRow } from "@/lib/billing/stripe-subscription";
import { getStripeClient } from "@/lib/stripe/stripe";

export const runtime = "nodejs";

async function resolveUserIdFromCustomer(customerId: string) {
  const admin = createAdminClient();
  const { data: customerRow } = await admin
    .from("billing_customers")
    .select("user_id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle<{ user_id: string }>();

  return customerRow?.user_id ?? null;
}

async function upsertBillingCustomer(input: { userId: string; customerId: string }) {
  const admin = createAdminClient();
  const { error } = await admin.from("billing_customers").upsert(
    {
      user_id: input.userId,
      stripe_customer_id: input.customerId,
      updated_at: new Date().toISOString(),
    } as never,
    { onConflict: "user_id" },
  );

  if (error) {
    throw new Error(`Failed to upsert billing customer: ${error.message}`);
  }
}

async function upsertSubscriptionRecord(input: {
  userId: string;
  subscription: Stripe.Subscription;
}) {
  const admin = createAdminClient();
  const { error } = await admin
    .from("billing_subscriptions")
    .upsert(
      {
        ...mapStripeSubscriptionToRow({
          userId: input.userId,
          subscription: input.subscription,
        }),
        updated_at: new Date().toISOString(),
      } as never,
      { onConflict: "stripe_subscription_id" },
    );

  if (error) {
    throw new Error(`Failed to upsert billing subscription: ${error.message}`);
  }
}

async function processCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId =
    session.metadata?.supabase_user_id ||
    session.client_reference_id ||
    null;
  const customerId = typeof session.customer === "string" ? session.customer : null;

  if (!userId || !customerId) {
    return;
  }

  await upsertBillingCustomer({ userId, customerId });

  if (typeof session.subscription !== "string") {
    return;
  }

  const stripe = getStripeClient();
  const subscription = await stripe.subscriptions.retrieve(session.subscription);
  await upsertSubscriptionRecord({ userId, subscription });
}

async function processSubscriptionEvent(subscription: Stripe.Subscription) {
  const customerId =
    typeof subscription.customer === "string" ? subscription.customer : null;
  let userId = subscription.metadata?.supabase_user_id || null;

  if (!userId && customerId) {
    userId = await resolveUserIdFromCustomer(customerId);
  }

  if (!userId) {
    return;
  }

  if (customerId) {
    await upsertBillingCustomer({ userId, customerId });
  }

  await upsertSubscriptionRecord({ userId, subscription });
}

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return NextResponse.json(
      { error: "Missing Stripe webhook configuration" },
      { status: 400 },
    );
  }

  const stripe = getStripeClient();
  const body = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error("Stripe webhook signature verification failed:", error);
    return NextResponse.json(
      { error: "Invalid Stripe webhook signature" },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { error: eventError } = await admin.from("billing_webhook_events").insert({
    event_id: event.id,
    event_type: event.type,
  } as never);

  if (eventError) {
    if (eventError.code === "23505") {
      return NextResponse.json({ received: true, duplicate: true });
    }

    console.error("Failed to record Stripe webhook event:", eventError);
    return NextResponse.json(
      { error: "Failed to record webhook event" },
      { status: 500 },
    );
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        await processCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        await processSubscriptionEvent(event.data.object as Stripe.Subscription);
        break;
      }
      case "invoice.paid":
      case "invoice.payment_failed": {
        break;
      }
      default:
        break;
    }
  } catch (error) {
    await admin
      .from("billing_webhook_events")
      .delete()
      .eq("event_id", event.id);
    console.error("Stripe webhook processing failed:", error);
    return NextResponse.json(
      { error: "Stripe webhook processing failed" },
      { status: 500 },
    );
  }

  return NextResponse.json({ received: true });
}
