import Anthropic from "@anthropic-ai/sdk";
import { CHANGELOG_SYSTEM_PROMPT } from "./prompts";
import type { ChangelogResult } from "./index";

export async function generateWithClaude(
  userPrompt: string,
  model: string = "claude-haiku-4-5-20251001"
): Promise<ChangelogResult> {
  const client = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });

  const message = await client.messages.create({
    model,
    max_tokens: 4096,
    system: CHANGELOG_SYSTEM_PROMPT,
    messages: [{ role: "user", content: userPrompt }],
  });

  const textBlock = message.content.find((block) => block.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("No text response from Claude");
  }

  return JSON.parse(textBlock.text) as ChangelogResult;
}
