"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

interface UpgradeButtonProps {
  action: "checkout" | "portal";
  plan?: "starter" | "pro";
}

export function UpgradeButton({ action, plan }: UpgradeButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const url =
        action === "checkout"
          ? "/api/billing/checkout"
          : "/api/billing/portal";

      const body =
        action === "checkout" && plan ? JSON.stringify({ plan }) : "{}";

      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
      });

      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      console.error("Billing action failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button onClick={handleClick} disabled={loading} className="w-full">
      {loading
        ? "Loading..."
        : action === "portal"
          ? "Manage Subscription"
          : `Upgrade to ${plan === "pro" ? "Pro" : "Starter"}`}
    </Button>
  );
}
