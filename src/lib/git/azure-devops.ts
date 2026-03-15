import type { IGitProvider, GitRepo, GitCommit, GitPR, GitTag } from "./types";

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

  async listRepos(org?: string): Promise<GitRepo[]> {
    if (!org) {
      throw new Error("Azure DevOps requires an organization name");
    }

    const projectsUrl = `https://dev.azure.com/${org}/_apis/projects?api-version=${API_VERSION}`;
    const projectsRes = await fetch(projectsUrl, { headers: this.headers() });
    if (!projectsRes.ok) {
      throw new Error(`Azure DevOps API error: ${projectsRes.status}`);
    }
    const projectsData = (await projectsRes.json()) as AzureDevOpsResponse<{
      id: string;
      name: string;
    }>;

    const repos: GitRepo[] = [];
    for (const project of projectsData.value) {
      const reposUrl = `https://dev.azure.com/${org}/${project.name}/_apis/git/repositories?api-version=${API_VERSION}`;
      const reposRes = await fetch(reposUrl, { headers: this.headers() });
      if (!reposRes.ok) continue;

      const reposData = (await reposRes.json()) as AzureDevOpsResponse<{
        id: string;
        name: string;
        defaultBranch?: string;
        webUrl: string;
        project: { name: string };
      }>;

      for (const repo of reposData.value) {
        repos.push({
          id: repo.id,
          fullName: `${org}/${repo.project.name}/${repo.name}`,
          name: repo.name,
          defaultBranch: repo.defaultBranch?.replace("refs/heads/", "") ?? "main",
          isPrivate: true,
          url: repo.webUrl,
        });
      }
    }

    return repos;
  }

  async listBranches(repoFullName: string): Promise<string[]> {
    const { org, project, repo } = this.parseRepoPath(repoFullName);
    const url = `https://dev.azure.com/${org}/${project}/_apis/git/repositories/${repo}/refs?filter=heads/&api-version=${API_VERSION}`;
    const response = await fetch(url, { headers: this.headers() });

    if (!response.ok) {
      throw new Error(`Azure DevOps API error: ${response.status}`);
    }

    const data = (await response.json()) as AzureDevOpsResponse<{
      name: string;
    }>;

    return data.value.map((ref) => ref.name.replace("refs/heads/", ""));
  }

  async listTags(repoFullName: string): Promise<GitTag[]> {
    const { org, project, repo } = this.parseRepoPath(repoFullName);
    const url = `https://dev.azure.com/${org}/${project}/_apis/git/repositories/${repo}/refs?filter=tags/&api-version=${API_VERSION}`;
    const response = await fetch(url, { headers: this.headers() });

    if (!response.ok) {
      throw new Error(`Azure DevOps API error: ${response.status}`);
    }

    const data = (await response.json()) as AzureDevOpsResponse<{
      name: string;
      objectId: string;
      peeledObjectId?: string;
    }>;

    // Get commit details for each tag to retrieve date
    const tags: GitTag[] = [];
    for (const ref of data.value) {
      const commitSha = ref.peeledObjectId ?? ref.objectId;
      const commitUrl = `https://dev.azure.com/${org}/${project}/_apis/git/repositories/${repo}/commits/${commitSha}?api-version=${API_VERSION}`;
      const commitRes = await fetch(commitUrl, { headers: this.headers() });
      const commitDate = commitRes.ok
        ? ((await commitRes.json()) as { author: { date: string } }).author.date
        : "";

      tags.push({
        name: ref.name.replace("refs/tags/", ""),
        date: commitDate,
        sha: commitSha,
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
    const { org, project, repo } = this.parseRepoPath(repoFullName);
    const params = new URLSearchParams({
      "api-version": API_VERSION,
      "$top": "100",
    });
    if (since) params.set("searchCriteria.fromDate", since);
    if (until) params.set("searchCriteria.toDate", until);
    if (branch) params.set("searchCriteria.itemVersion.version", branch);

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
    state: "merged" | "closed" | "open" = "merged",
    targetBranch?: string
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
    if (targetBranch) {
      params.set("searchCriteria.targetRefName", `refs/heads/${targetBranch}`);
    }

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
