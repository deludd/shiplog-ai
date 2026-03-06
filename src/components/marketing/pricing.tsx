import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckIcon } from "lucide-react";
import { PLANS } from "@/lib/stripe";

const planOrder = ["free", "starter", "pro"] as const;

export function Pricing() {
  return (
    <section id="pricing" className="border-t border-zinc-800 px-4 py-20">
      <div className="mx-auto max-w-5xl">
        <div className="mb-12 text-center">
          <h2 className="text-3xl font-bold text-white md:text-4xl">
            Simple, transparent pricing
          </h2>
          <p className="mt-3 text-zinc-400">
            Start free. Upgrade when you need more.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-3">
          {planOrder.map((planKey) => {
            const plan = PLANS[planKey];
            const isPopular = planKey === "starter";

            return (
              <div
                key={planKey}
                className={`relative rounded-xl border p-6 ${
                  isPopular
                    ? "border-violet-500 bg-violet-950/30"
                    : "border-zinc-800 bg-zinc-900/50"
                }`}
              >
                {isPopular && (
                  <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-violet-600">
                    Most Popular
                  </Badge>
                )}

                <div className="mb-4">
                  <h3 className="text-lg font-semibold text-white">
                    {plan.name}
                  </h3>
                  <div className="mt-1">
                    <span className="text-4xl font-black text-white">
                      ${plan.price}
                    </span>
                    {plan.price > 0 && (
                      <span className="text-zinc-400">/month</span>
                    )}
                  </div>
                </div>

                <ul className="mb-6 space-y-2.5">
                  {plan.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-center gap-2 text-sm text-zinc-300"
                    >
                      <CheckIcon className="h-4 w-4 shrink-0 text-green-500" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link href="/login">
                  <Button
                    className={`w-full ${
                      isPopular
                        ? "bg-violet-600 hover:bg-violet-700"
                        : "border-zinc-700 bg-transparent text-white hover:bg-zinc-800"
                    }`}
                    variant={isPopular ? "default" : "outline"}
                  >
                    {plan.price === 0 ? "Get started free" : "Start free trial"}
                  </Button>
                </Link>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
