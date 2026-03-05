import Stripe from "stripe";
import type { Plan } from "./supabase/types";

function getStripe(): Stripe {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: "2026-02-25.clover",
  });
}

export const PLANS: Record<
  Plan,
  {
    name: string;
    price: number;
    priceId?: string;
    features: string[];
    limits: { projects: number; entriesPerMonth: number };
  }
> = {
  free: {
    name: "Free",
    price: 0,
    features: [
      "1 project",
      "5 entries/month",
      'Powered by ShipLog" badge',
    ],
    limits: { projects: 1, entriesPerMonth: 5 },
  },
  starter: {
    name: "Starter",
    price: 19,
    priceId: process.env.STRIPE_STARTER_PRICE_ID,
    features: [
      "3 projects",
      "Unlimited entries",
      "No badge",
      "Embeddable widget",
    ],
    limits: { projects: 3, entriesPerMonth: Infinity },
  },
  pro: {
    name: "Pro",
    price: 39,
    priceId: process.env.STRIPE_PRO_PRICE_ID,
    features: [
      "10 projects",
      "Custom domain",
      "Email notifications",
      "API access",
      "Claude Sonnet AI",
    ],
    limits: { projects: 10, entriesPerMonth: Infinity },
  },
};

export async function createCheckoutSession(
  userId: string,
  plan: "starter" | "pro",
  customerId?: string | null
): Promise<string> {
  const priceId = PLANS[plan].priceId;
  if (!priceId) throw new Error(`No price ID for plan: ${plan}`);

  const session = await getStripe().checkout.sessions.create({
    mode: "subscription",
    customer: customerId ?? undefined,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings/billing?success=true`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings/billing`,
    metadata: { userId, plan },
    subscription_data: { metadata: { userId, plan } },
  });

  return session.url!;
}

export async function createPortalSession(
  customerId: string
): Promise<string> {
  const session = await getStripe().billingPortal.sessions.create({
    customer: customerId,
    return_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard/settings/billing`,
  });
  return session.url;
}

export function getPlanFromPriceId(priceId: string): Plan {
  for (const [plan, config] of Object.entries(PLANS)) {
    if (config.priceId === priceId) return plan as Plan;
  }
  return "free";
}
