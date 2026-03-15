import { NextResponse } from "next/server";
import { z } from "zod/v4";
import { createClient } from "@/lib/supabase/server";
import { createGitProvider } from "@/lib/git";
import { generateChangelog } from "@/lib/ai";
import type { Database } from "@/lib/supabase/types";

type Project = Database["public"]["Tables"]["projects"]["Row"];
type Profile = Database["public"]["Tables"]["profiles"]["Row"];

const generateSchema = z.object({
  projectId: z.uuid(),
  branch: z.string().optional(),
  since: z.string().optional(),
  until: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { projectId, branch, since, until } = generateSchema.parse(body);

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get provider token from session as fallback
    const { data: { session } } = await supabase.auth.getSession();
    const providerToken = session?.provider_token ?? "";

    // Get project
    const projectResult = await supabase
      .from("projects")
      .select("*")
      .eq("id", projectId)
      .eq("user_id", user.id)
      .single();
    const project = projectResult.data as unknown as Project | null;

    if (!project) {
      return NextResponse.json(
        { error: "Project not found" },
        { status: 404 }
      );
    }

    // Check plan limits
    const profileResult = await supabase
      .from("profiles")
      .select("plan")
      .eq("id", user.id)
      .single();
    const profile = profileResult.data as unknown as Pick<Profile, "plan"> | null;

    if (profile?.plan === "free") {
      const { count } = await supabase
        .from("changelog_entries")
        .select("*", { count: "exact", head: true })
        .eq("project_id", projectId);

      if (count !== null && count >= 5) {
        return NextResponse.json(
          { error: "Free plan limited to 5 entries per month. Upgrade to continue." },
          { status: 403 }
        );
      }
    }

    // Fetch commits and PRs from git provider
    const gitProvider = createGitProvider(
      project.git_provider,
      project.git_access_token || providerToken
    );

    // Determine date range
    let sinceDate = since;
    if (!sinceDate) {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      sinceDate = thirtyDaysAgo.toISOString();
    }

    const [commits, pullRequests] = await Promise.all([
      gitProvider.getCommits(
        project.repo_full_name,
        sinceDate,
        until,
        branch
      ),
      gitProvider.getPullRequests(project.repo_full_name, "merged", branch),
    ]);

    // Generate changelog with AI
    const result = await generateChangelog(commits, pullRequests, {
      provider: project.ai_provider,
      tone: project.changelog_tone ?? "professional",
      isPro: profile?.plan === "pro",
    });

    // Create entry
    const entryResult = await supabase
      .from("changelog_entries")
      .insert({
        project_id: projectId,
        title: result.title,
        summary: result.summary,
        content_json: result as unknown as Record<string, unknown>,
      })
      .select()
      .single();
    const entry = entryResult.data as unknown as { id: string } | null;
    const entryError = entryResult.error;

    if (entryError || !entry) {
      return NextResponse.json(
        { error: "Failed to create entry" },
        { status: 500 }
      );
    }

    // Create items
    if (result.items.length > 0) {
      await supabase.from("changelog_items").insert(
        result.items.map((item, index) => ({
          entry_id: entry.id,
          type: item.type,
          title: item.title,
          description: item.description,
          pr_number: item.pr_number,
          sort_order: index,
        }))
      );
    }

    return NextResponse.json({ entryId: entry.id });
  } catch (error) {
    console.error("Generate error:", error);
    return NextResponse.json(
      { error: "Failed to generate changelog" },
      { status: 500 }
    );
  }
}
