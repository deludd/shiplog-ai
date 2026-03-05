export interface GitRepo {
  id: string;
  fullName: string;
  name: string;
  defaultBranch: string;
  isPrivate: boolean;
  url: string;
}

export interface GitCommit {
  sha: string;
  message: string;
  author: string;
  date: string;
  url: string;
}

export interface GitPR {
  number: number;
  title: string;
  body: string | null;
  author: string;
  mergedAt: string | null;
  labels: string[];
  url: string;
}

export interface IGitProvider {
  listRepos(): Promise<GitRepo[]>;
  getCommits(
    repoFullName: string,
    since?: string,
    until?: string
  ): Promise<GitCommit[]>;
  getPullRequests(
    repoFullName: string,
    state?: "merged" | "closed" | "open"
  ): Promise<GitPR[]>;
  setupWebhook(
    repoFullName: string,
    webhookUrl: string,
    secret: string
  ): Promise<string>;
}
