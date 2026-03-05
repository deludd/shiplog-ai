import type { GitProvider } from "@/lib/supabase/types";
import type { IGitProvider } from "./types";
import { GitHubProvider } from "./github";
import { AzureDevOpsProvider } from "./azure-devops";
import { GitLabProvider } from "./gitlab";

export function createGitProvider(
  provider: GitProvider,
  accessToken: string
): IGitProvider {
  switch (provider) {
    case "github":
      return new GitHubProvider(accessToken);
    case "azure-devops":
      return new AzureDevOpsProvider(accessToken);
    case "gitlab":
      return new GitLabProvider(accessToken);
    default:
      throw new Error(`Unknown git provider: ${provider as string}`);
  }
}

export type { IGitProvider, GitRepo, GitCommit, GitPR } from "./types";
