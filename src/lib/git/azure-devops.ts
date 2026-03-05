import type { IGitProvider, GitRepo, GitCommit, GitPR } from "./types";

const API_VERSION = "7.1";

interface AzureDevOpsResponse<T> {
  value: T[];
  count: number;
}

export class AzureDevOpsProvider implements IGitProvider {
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  private headers(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.accessToken}`,
      "Content-Type": "application/json",
    };
  }

  private parseRepoPath(repoFullName: string): {
    org: string;
    project: string;
    repo: string;
  } {
    const parts = repoFullName.split("/");
    if (parts.length !== 3) {
      throw new Error(
        "Azure DevOps repo path must be org/project/repo (3 segments)"
      );
    }
    return { org: parts[0], project: parts[1], repo: parts[2] };
  }

  async listRepos(): Promise<GitRepo[]> {
    // Azure DevOps requires knowing the org. We extract it from a profile call.
    // For now, this requires the org to be passed differently or repos pre-configured.
    throw new Error(
      "listRepos requires organization context. Use project-level API."
    );
  }

  async getCommits(
    repoFullName: string,
    since?: string,
    until?: string
  ): Promise<GitCommit[]> {
    const { org, project, repo } = this.parseRepoPath(repoFullName);
    const params = new URLSearchParams({
      "api-version": API_VERSION,
      "$top": "100",
    });
    if (since) params.set("searchCriteria.fromDate", since);
    if (until) params.set("searchCriteria.toDate", until);

    const url = `https://dev.azure.com/${org}/${project}/_apis/git/repositories/${repo}/commits?${params}`;
    const response = await fetch(url, { headers: this.headers() });

    if (!response.ok) {
      throw new Error(`Azure DevOps API error: ${response.status}`);
    }

    const data = (await response.json()) as AzureDevOpsResponse<{
      commitId: string;
      comment: string;
      author: { name: string; date: string };
      remoteUrl: string;
    }>;

    return data.value.map((commit) => ({
      sha: commit.commitId,
      message: commit.comment,
      author: commit.author.name,
      date: commit.author.date,
      url: commit.remoteUrl,
    }));
  }

  async getPullRequests(
    repoFullName: string,
    state: "merged" | "closed" | "open" = "merged"
  ): Promise<GitPR[]> {
    const { org, project, repo } = this.parseRepoPath(repoFullName);
    const statusMap = {
      merged: "completed",
      closed: "abandoned",
      open: "active",
    } as const;

    const params = new URLSearchParams({
      "api-version": API_VERSION,
      "searchCriteria.status": statusMap[state],
      "$top": "50",
    });

    const url = `https://dev.azure.com/${org}/${project}/_apis/git/repositories/${repo}/pullrequests?${params}`;
    const response = await fetch(url, { headers: this.headers() });

    if (!response.ok) {
      throw new Error(`Azure DevOps API error: ${response.status}`);
    }

    const data = (await response.json()) as AzureDevOpsResponse<{
      pullRequestId: number;
      title: string;
      description: string | null;
      createdBy: { displayName: string };
      closedDate: string | null;
      labels?: { name: string }[];
      url: string;
    }>;

    return data.value.map((pr) => ({
      number: pr.pullRequestId,
      title: pr.title,
      body: pr.description,
      author: pr.createdBy.displayName,
      mergedAt: pr.closedDate,
      labels: pr.labels?.map((l) => l.name) ?? [],
      url: pr.url,
    }));
  }

  async setupWebhook(
    repoFullName: string,
    webhookUrl: string,
    _secret: string
  ): Promise<string> {
    const { org, project } = this.parseRepoPath(repoFullName);

    const url = `https://dev.azure.com/${org}/${project}/_apis/hooks/subscriptions?api-version=${API_VERSION}`;
    const response = await fetch(url, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify({
        publisherId: "tfs",
        eventType: "git.push",
        consumerId: "webHooks",
        consumerActionId: "httpRequest",
        publisherInputs: {
          projectId: project,
        },
        consumerInputs: {
          url: webhookUrl,
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`Azure DevOps webhook creation failed: ${response.status}`);
    }

    const data = (await response.json()) as { id: string };
    return data.id;
  }
}
