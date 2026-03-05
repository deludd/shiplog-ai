import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { createClient } from "@/lib/supabase/server";

const subscribeSchema = z.object({
  projectId: z.uuid(),
  email: z.email(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { projectId, email } = subscribeSchema.parse(body);

    const supabase = await createClient();

    // Verify project is public
    const projectResult = await supabase
      .from("projects")
      .select("id, is_public")
      .eq("id", projectId)
      .eq("is_public", true)
      .single();

    if (!projectResult.data) {
      return NextResponse.json(
        { error: "Project not found" },
        { status: 404 }
      );
    }

    const { error } = await supabase.from("subscribers").insert({
      project_id: projectId,
      email,
    });

    if (error?.code === "23505") {
      // Already subscribed
      return NextResponse.json({ message: "Already subscribed" });
    }

    if (error) {
      return NextResponse.json(
        { error: "Failed to subscribe" },
        { status: 500 }
      );
    }

    return NextResponse.json({ message: "Subscribed successfully" });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
