import OpenAI from "openai";
import { CHANGELOG_SYSTEM_PROMPT } from "./prompts";
import type { ChangelogResult } from "./index";

export async function generateWithOpenAI(
  userPrompt: string,
  model: string = "gpt-4o-mini"
): Promise<ChangelogResult> {
  const client = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
  });

  const completion = await client.chat.completions.create({
    model,
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: CHANGELOG_SYSTEM_PROMPT },
      { role: "user", content: userPrompt },
    ],
    max_tokens: 4096,
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response from OpenAI");
  }

  return JSON.parse(content) as ChangelogResult;
}
