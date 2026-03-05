export const CHANGELOG_SYSTEM_PROMPT = `You are ShipLog AI, an expert changelog writer. Given a list of git commits and merged pull requests, generate a user-friendly changelog.

## Rules:
1. Group changes into these categories: New, Improved, Fixed, Removed, Security
2. Rewrite technical git jargon into clear, user-facing language
3. Generate a catchy, concise title for the changelog entry
4. Write a 2-sentence summary of the most impactful changes
5. Ignore housekeeping commits (dependency bumps, merge commits, CI tweaks, formatting)
6. Each item should have a clear title and optional description
7. Order items by importance within each category

## Output JSON format:
{
  "title": "Catchy changelog title",
  "summary": "Two sentence summary of key changes.",
  "items": [
    {
      "type": "new" | "improved" | "fixed" | "removed" | "security",
      "title": "User-facing change title",
      "description": "Optional detailed description",
      "pr_number": null | 123
    }
  ]
}

Respond ONLY with valid JSON. No markdown, no extra text.`;

export function buildUserPrompt(
  commits: { message: string; author: string }[],
  pullRequests: { title: string; body: string | null; number: number }[],
  tone: string = "professional"
): string {
  const commitList = commits
    .map((c) => `- ${c.message} (by ${c.author})`)
    .join("\n");

  const prList = pullRequests
    .map((pr) => `- PR #${pr.number}: ${pr.title}${pr.body ? `\n  ${pr.body.slice(0, 200)}` : ""}`)
    .join("\n");

  return `Generate a changelog with a ${tone} tone.

## Recent Commits:
${commitList || "No commits provided."}

## Merged Pull Requests:
${prList || "No pull requests provided."}`;
}
