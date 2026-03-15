import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { createClient } from "@/lib/supabase/server";
import { createGitProvider } from "@/lib/git";
import type { Database } from "@/lib/supabase/types";

type Project = Database["public"]["Tables"]["projects"]["Row"];

const schema = z.object({
  projectId: z.uuid(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { projectId } = schema.parse(body);

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: { session } } = await supabase.auth.getSession();

    const projectResult = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .eq("user_id", user.id)
      .single();
    const project = projectResult.data as unknown as Project | null;

    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const gitProvider = createGitProvider(
      project.git_provider,
      project.git_access_token || session?.provider_token || ""
    );

    const branches = await gitProvider.listBranches(project.repo_full_name);
    return NextResponse.json({ branches });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list branches";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
