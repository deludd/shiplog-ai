"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { GitProvider } from "@/lib/supabase/types";
import { cn } from "@/lib/utils";

interface RepoOption {
  fullName: string;
  name: string;
}

const providers: { value: GitProvider; label: string }[] = [
  { value: "github", label: "GitHub" },
  { value: "azure-devops", label: "Azure DevOps" },
  { value: "gitlab", label: "GitLab" },
];

export default function NewProjectPage() {
  const router = useRouter();
  const [selectedProvider, setSelectedProvider] = useState<GitProvider | null>(
    null
  );
  const [repoFullName, setRepoFullName] = useState("");
  const [projectName, setProjectName] = useState("");
  const [accessToken, setAccessToken] = useState("");
  const [azureOrg, setAzureOrg] = useState("");
  const [repos, setRepos] = useState<RepoOption[]>([]);
  const [loadingRepos, setLoadingRepos] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function fetchRepos() {
    if (!selectedProvider) return;
    if (selectedProvider === "azure-devops" && (!accessToken || !azureOrg)) return;

    setLoadingRepos(true);
    setError(null);
    setRepos([]);
    setRepoFullName("");

    try {
      const res = await fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: selectedProvider,
          accessToken: accessToken || undefined,
          org: azureOrg || undefined,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to fetch repos");
      }

      const data = await res.json() as { repos: RepoOption[] };
      setRepos(data.repos);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch repos");
    } finally {
      setLoadingRepos(false);
    }
  }

  function handleProviderSelect(provider: GitProvider) {
    setSelectedProvider(provider);
    setRepos([]);
    setRepoFullName("");
    setAccessToken("");
    setAzureOrg("");
    setProjectName("");
    setError(null);

    // Auto-fetch for GitHub (uses session token)
    if (provider === "github") {
      setLoadingRepos(true);
      fetch("/api/repos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ provider: "github" }),
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.repos) setRepos(data.repos);
        })
        .catch(() => {})
        .finally(() => setLoadingRepos(false));
    }
  }

  function handleRepoSelect(fullName: string) {
    setRepoFullName(fullName);
    // Auto-fill project name from repo name
    const parts = fullName.split("/");
    const repoName = parts[parts.length - 1];
    if (!projectName) {
      setProjectName(repoName);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProvider || !repoFullName || !projectName) return;

    setLoading(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!user) {
      setError("Not authenticated");
      setLoading(false);
      return;
    }

    const slug = projectName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const { error: insertError } = await supabase.from("projects").insert({
      user_id: user.id,
      name: projectName,
      slug,
      git_provider: selectedProvider,
      repo_full_name: repoFullName,
      git_access_token: accessToken || session?.provider_token || null,
    });

    if (insertError) {
      setError(insertError.message);
      setLoading(false);
      return;
    }

    router.push("/dashboard/projects");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-3xl font-bold">Connect a Repository</h1>

      <div className="grid gap-4 md:grid-cols-3">
        {providers.map((p) => (
          <Card
            key={p.value}
            className={cn(
              "cursor-pointer transition-shadow hover:shadow-md",
              selectedProvider === p.value && "ring-2 ring-primary"
            )}
            onClick={() => handleProviderSelect(p.value)}
          >
            <CardHeader className="text-center">
              <CardTitle className="text-base">{p.label}</CardTitle>
            </CardHeader>
          </Card>
        ))}
      </div>

      {selectedProvider && (
        <Card>
          <CardHeader>
            <CardTitle>Project Details</CardTitle>
            <CardDescription>
              {selectedProvider === "github"
                ? "Select a repository from your GitHub account"
                : selectedProvider === "azure-devops"
                  ? "Enter your PAT and organization to load repositories"
                  : "Enter your PAT to load repositories"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Azure DevOps / GitLab: PAT + org first */}
              {selectedProvider !== "github" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="token">Personal Access Token</Label>
                    <Input
                      id="token"
                      type="password"
                      value={accessToken}
                      onChange={(e) => setAccessToken(e.target.value)}
                      placeholder="Paste your PAT here"
                    />
                    <p className="text-xs text-muted-foreground">
                      {selectedProvider === "azure-devops"
                        ? "Create at dev.azure.com → User Settings → Personal access tokens (scope: Code Read)"
                        : "Create at GitLab → Settings → Access Tokens (scope: read_api)"}
                    </p>
                  </div>
                  {selectedProvider === "azure-devops" && (
                    <div className="space-y-2">
                      <Label htmlFor="org">Organization</Label>
                      <Input
                        id="org"
                        value={azureOrg}
                        onChange={(e) => setAzureOrg(e.target.value)}
                        placeholder="your-organization"
                      />
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={fetchRepos}
                    disabled={loadingRepos || !accessToken || (selectedProvider === "azure-devops" && !azureOrg)}
                  >
                    {loadingRepos ? "Loading..." : "Load Repositories"}
                  </Button>
                </>
              )}

              {/* Repo list */}
              {loadingRepos && selectedProvider === "github" && (
                <p className="text-sm text-muted-foreground">Loading repositories...</p>
              )}

              {repos.length > 0 && (
                <div className="space-y-2">
                  <Label>Select Repository</Label>
                  <div className="max-h-64 overflow-y-auto rounded-md border">
                    {repos.map((repo) => (
                      <button
                        key={repo.fullName}
                        type="button"
                        className={cn(
                          "w-full px-3 py-2 text-left text-sm hover:bg-accent transition-colors",
                          repoFullName === repo.fullName && "bg-accent font-medium"
                        )}
                        onClick={() => handleRepoSelect(repo.fullName)}
                      >
                        <span className="font-mono">{repo.fullName}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Selected repo form */}
              {repoFullName && (
                <form onSubmit={handleSubmit} className="space-y-4 border-t pt-4">
                  <div className="space-y-2">
                    <Label>Selected Repository</Label>
                    <p className="text-sm font-mono bg-muted px-3 py-2 rounded-md">
                      {repoFullName}
                    </p>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="name">Project Name</Label>
                    <Input
                      id="name"
                      value={projectName}
                      onChange={(e) => setProjectName(e.target.value)}
                      placeholder="My Awesome Project"
                      required
                    />
                  </div>
                  {error && <p className="text-sm text-destructive">{error}</p>}
                  <Button type="submit" disabled={loading}>
                    {loading ? "Creating..." : "Create Project"}
                  </Button>
                </form>
              )}

              {repos.length === 0 && !loadingRepos && selectedProvider === "github" && (
                <p className="text-sm text-muted-foreground">
                  No repositories found. Try re-logging in to refresh your GitHub token.
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
