import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createGitProvider } from "@/lib/git";
import type { GitProvider } from "@/lib/supabase/types";

export async function POST(request: Request) {
  try {
    const body = await request.json() as {
      provider: GitProvider;
      accessToken?: string;
      org?: string;
    };

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // For GitHub, use session provider token if no access token provided
    let token = body.accessToken ?? "";
    if (body.provider === "github" && !token) {
      const { data: { session } } = await supabase.auth.getSession();
      token = session?.provider_token ?? "";
    }

    const gitProvider = createGitProvider(body.provider, token);
    const repos = await gitProvider.listRepos(body.org);

    return NextResponse.json({ repos });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to list repos";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
