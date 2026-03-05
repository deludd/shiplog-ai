import { NextResponse } from "next/server";
import crypto from "crypto";
import { createClient } from "@/lib/supabase/server";

function verifyGitHubSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  const hmac = crypto.createHmac("sha256", secret);
  hmac.update(payload);
  const digest = `sha256=${hmac.digest("hex")}`;
  return crypto.timingSafeEqual(Buffer.from(digest), Buffer.from(signature));
}

export async function POST(request: Request) {
  const payload = await request.text();
  const signature = request.headers.get("x-hub-signature-256") ?? "";
  const eventType = request.headers.get("x-github-event") ?? "";
  const deliveryId = request.headers.get("x-github-delivery") ?? "";

  const secret = process.env.GITHUB_WEBHOOK_SECRET ?? "";
  if (!verifyGitHubSignature(payload, signature, secret)) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }

  const supabase = await createClient();

  // Check idempotency
  const { data: existing } = await supabase
    .from("webhook_events")
    .select("id")
    .eq("provider", "github")
    .eq("external_id", deliveryId)
    .single();

  if (existing) {
    return NextResponse.json({ message: "Already processed" });
  }

  // Record the event
  await supabase.from("webhook_events").insert({
    provider: "github",
    external_id: deliveryId,
    payload: JSON.parse(payload) as Record<string, unknown>,
  });

  // Handle push event - trigger auto-generate if enabled
  if (eventType === "push" || eventType === "pull_request") {
    const body = JSON.parse(payload) as Record<string, unknown>;
    const repoFullName = (body.repository as Record<string, unknown>)
      ?.full_name as string | undefined;

    if (repoFullName) {
      const projectResult = await supabase
        .from("projects")
        .select("id, auto_generate")
        .eq("repo_full_name", repoFullName)
        .eq("auto_generate", true)
        .single();

      if (projectResult.data) {
        const project = projectResult.data as unknown as {
          id: string;
          auto_generate: boolean;
        };
        // Fire and forget auto-generation
        fetch(
          `${process.env.NEXT_PUBLIC_APP_URL}/api/generate`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ projectId: project.id }),
          }
        ).catch(() => {});
      }
    }
  }

  return NextResponse.json({ message: "Processed" });
}
