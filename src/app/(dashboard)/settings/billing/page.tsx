import { createClient } from "@/lib/supabase/server";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckIcon } from "lucide-react";
import { PLANS } from "@/lib/stripe";
import { UpgradeButton } from "./upgrade-button";
import type { Database } from "@/lib/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

export default async function BillingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const profileResult = await supabase
    .from("profiles")
    .select("plan, stripe_customer_id")
    .eq("id", user?.id ?? "")
    .single();
  const profile = profileResult.data as unknown as Pick<
    Profile,
    "plan" | "stripe_customer_id"
  > | null;

  const currentPlan = profile?.plan ?? "free";
  const hasCustomer = Boolean(profile?.stripe_customer_id);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Billing</h1>
        <p className="text-muted-foreground">
          Manage your subscription and billing
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Current Plan</CardTitle>
          <CardDescription>
            You are on the{" "}
            <span className="font-semibold capitalize">{currentPlan}</span> plan
          </CardDescription>
        </CardHeader>
        {hasCustomer && (
          <CardContent>
            <UpgradeButton action="portal" />
          </CardContent>
        )}
      </Card>

      <Separator />

      <div className="grid gap-4 md:grid-cols-3">
        {(Object.entries(PLANS) as [keyof typeof PLANS, (typeof PLANS)[keyof typeof PLANS]][]).map(
          ([planKey, plan]) => (
            <Card
              key={planKey}
              className={
                currentPlan === planKey ? "ring-2 ring-primary" : ""
              }
            >
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>{plan.name}</CardTitle>
                  {currentPlan === planKey && (
                    <Badge>Current</Badge>
                  )}
                </div>
                <CardDescription>
                  <span className="text-2xl font-bold">${plan.price}</span>
                  {plan.price > 0 && (
                    <span className="text-muted-foreground">/month</span>
                  )}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ul className="space-y-2">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2 text-sm">
                      <CheckIcon className="h-4 w-4 text-green-500" />
                      {feature}
                    </li>
                  ))}
                </ul>
                {planKey !== "free" && currentPlan !== planKey && (
                  <UpgradeButton action="checkout" plan={planKey as "starter" | "pro"} />
                )}
              </CardContent>
            </Card>
          )
        )}
      </div>
    </div>
  );
}
