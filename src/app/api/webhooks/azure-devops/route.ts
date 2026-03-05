import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const payload = await request.text();
  const body = JSON.parse(payload) as Record<string, unknown>;

  // Azure DevOps uses shared secret in basic auth or custom header
  const authHeader = request.headers.get("authorization") ?? "";
  const expectedSecret = process.env.AZURE_DEVOPS_WEBHOOK_SECRET ?? "";
  if (expectedSecret && !authHeader.includes(expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const eventId = (body.id as string) ?? "";
  const eventType = (body.eventType as string) ?? "";

  const supabase = await createClient();

  // Idempotency check
  const { data: existing } = await supabase
    .from("webhook_events")
    .select("id")
    .eq("provider", "azure-devops")
    .eq("external_id", eventId)
    .single();

  if (existing) {
    return NextResponse.json({ message: "Already processed" });
  }

  await supabase.from("webhook_events").insert({
    provider: "azure-devops",
    external_id: eventId,
    payload: body,
  });

  if (eventType === "git.push") {
    const resource = body.resource as Record<string, unknown>;
    const repoId = (resource?.repository as Record<string, unknown>)?.id as
      | string
      | undefined;

    if (repoId) {
      const projectResult = await supabase
        .from("projects")
        .select("id, auto_generate")
        .eq("auto_generate", true)
        .single();

      if (projectResult.data) {
        const project = projectResult.data as unknown as {
          id: string;
          auto_generate: boolean;
        };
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
