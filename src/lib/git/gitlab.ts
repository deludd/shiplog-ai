import type { IGitProvider, GitRepo, GitCommit, GitPR, GitTag } from "./types";

export class GitLabProvider implements IGitProvider {
  constructor(_accessToken: string) {
    // GitLab implementation will use REST API v4
  }

  async listRepos(_org?: string): Promise<GitRepo[]> {
    throw new Error("GitLab provider not yet implemented");
  }

  async listBranches(_repoFullName: string): Promise<string[]> {
    throw new Error("GitLab provider not yet implemented");
  }

  async listTags(_repoFullName: string): Promise<GitTag[]> {
    throw new Error("GitLab provider not yet implemented");
  }

  async getCommits(
    _repoFullName: string,
    _since?: string,
    _until?: string,
    _branch?: string
  ): Promise<GitCommit[]> {
    throw new Error("GitLab provider not yet implemented");
  }

  async getPullRequests(
    _repoFullName: string,
    _state?: "merged" | "closed" | "open",
    _targetBranch?: string
  ): Promise<GitPR[]> {
    throw new Error("GitLab provider not yet implemented");
  }

  async setupWebhook(
    _repoFullName: string,
    _webhookUrl: string,
    _secret: string
  ): Promise<string> {
    throw new Error("GitLab provider not yet implemented");
  }
}
