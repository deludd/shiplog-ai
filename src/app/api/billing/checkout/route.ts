import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { createClient } from "@/lib/supabase/server";
import { createCheckoutSession } from "@/lib/stripe";
import type { Database } from "@/lib/supabase/types";

type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const checkoutSchema = z.object({
  plan: z.enum(["starter", "pro"]),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { plan } = checkoutSchema.parse(body);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const profileResult = await supabase
      .from("profiles")
      .select("stripe_customer_id")
      .eq("id", user.id)
      .single();
    const profile = profileResult.data as unknown as Pick<Profile, "stripe_customer_id"> | null;

    const url = await createCheckoutSession(
      user.id,
      plan,
      profile?.stripe_customer_id
    );

    return NextResponse.json({ url });
  } catch {
    return NextResponse.json({ error: "Failed to create checkout" }, { status: 500 });
  }
}
