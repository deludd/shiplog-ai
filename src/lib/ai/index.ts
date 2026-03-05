import type { AiProvider, ChangelogItemType } from "@/lib/supabase/types";
import type { GitCommit, GitPR } from "@/lib/git/types";
import { buildUserPrompt } from "./prompts";
import { generateWithClaude } from "./claude";
import { generateWithOpenAI } from "./openai";

export interface ChangelogResultItem {
  type: ChangelogItemType;
  title: string;
  description: string | null;
  pr_number: number | null;
}

export interface ChangelogResult {
  title: string;
  summary: string;
  items: ChangelogResultItem[];
}

export async function generateChangelog(
  commits: GitCommit[],
  pullRequests: GitPR[],
  options: {
    provider?: AiProvider;
    tone?: string;
    isPro?: boolean;
  } = {}
): Promise<ChangelogResult> {
  const { provider = "claude", tone = "professional", isPro = false } = options;

  const userPrompt = buildUserPrompt(
    commits.map((c) => ({ message: c.message, author: c.author })),
    pullRequests.map((pr) => ({
      title: pr.title,
      body: pr.body,
      number: pr.number,
    })),
    tone
  );

  // Use Sonnet for Pro plan, Haiku for others
  const claudeModel = isPro
    ? "claude-sonnet-4-5-20250514"
    : "claude-haiku-4-5-20251001";

  if (provider === "claude") {
    try {
      return await generateWithClaude(userPrompt, claudeModel);
    } catch (error) {
      console.error("Claude failed, falling back to OpenAI:", error);
      return await generateWithOpenAI(userPrompt);
    }
  }

  try {
    return await generateWithOpenAI(userPrompt);
  } catch (error) {
    console.error("OpenAI failed, falling back to Claude:", error);
    return await generateWithClaude(userPrompt, claudeModel);
  }
}
