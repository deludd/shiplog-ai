import { Octokit } from "@octokit/rest";
import type { IGitProvider, GitRepo, GitCommit, GitPR, GitTag } from "./types";

export class GitHubProvider implements IGitProvider {
  private octokit: Octokit;

  constructor(accessToken: string) {
    this.octokit = new Octokit({ auth: accessToken || undefined });
  }

  async listRepos(_org?: string): Promise<GitRepo[]> {
    const { data } = await this.octokit.repos.listForAuthenticatedUser({
      sort: "updated",
      per_page: 100,
    });

    return data.map((repo) => ({
      id: repo.id.toString(),
      fullName: repo.full_name,
      name: repo.name,
      defaultBranch: repo.default_branch,
      isPrivate: repo.private,
      url: repo.html_url,
    }));
  }

  async listBranches(repoFullName: string): Promise<string[]> {
    const [owner, repo] = repoFullName.split("/");
    const { data } = await this.octokit.repos.listBranches({
      owner,
      repo,
      per_page: 100,
    });
    return data.map((b) => b.name);
  }

  async listTags(repoFullName: string): Promise<GitTag[]> {
    const [owner, repo] = repoFullName.split("/");
    const { data } = await this.octokit.repos.listTags({
      owner,
      repo,
      per_page: 50,
    });

    const tags: GitTag[] = [];
    for (const tag of data) {
      // Get the commit date for this tag
      const { data: commitData } = await this.octokit.repos.getCommit({
        owner,
        repo,
        ref: tag.commit.sha,
      });
      tags.push({
        name: tag.name,
        date: commitData.commit.committer?.date ?? "",
        sha: tag.commit.sha,
      });
    }
    return tags;
  }

  async getCommits(
    repoFullName: string,
    since?: string,
    until?: string,
    branch?: string
  ): Promise<GitCommit[]> {
    const [owner, repo] = repoFullName.split("/");
    const { data } = await this.octokit.repos.listCommits({
      owner,
      repo,
      since,
      until,
      sha: branch,
      per_page: 100,
    });

    return data.map((commit) => ({
      sha: commit.sha,
      message: commit.commit.message,
      author: commit.commit.author?.name ?? "Unknown",
      date: commit.commit.author?.date ?? "",
      url: commit.html_url,
    }));
  }

  async getPullRequests(
    repoFullName: string,
    state: "merged" | "closed" | "open" = "merged",
    targetBranch?: string
  ): Promise<GitPR[]> {
    const [owner, repo] = repoFullName.split("/");
    const ghState = state === "merged" ? "closed" : state;

    const { data } = await this.octokit.pulls.list({
      owner,
      repo,
      state: ghState,
      base: targetBranch,
      sort: "updated",
      direction: "desc",
      per_page: 50,
    });

    const prs = state === "merged" ? data.filter((pr) => pr.merged_at) : data;

    return prs.map((pr) => ({
      number: pr.number,
      title: pr.title,
      body: pr.body,
      author: pr.user?.login ?? "Unknown",
      mergedAt: pr.merged_at,
      labels: pr.labels.map((l) => (typeof l === "string" ? l : l.name ?? "")),
      url: pr.html_url,
    }));
  }

  async setupWebhook(
    repoFullName: string,
    webhookUrl: string,
    secret: string
  ): Promise<string> {
    const [owner, repo] = repoFullName.split("/");
    const { data } = await this.octokit.repos.createWebhook({
      owner,
      repo,
      config: {
        url: webhookUrl,
        content_type: "json",
        secret,
      },
      events: ["push", "pull_request"],
      active: true,
    });

    return data.id.toString();
  }
}
