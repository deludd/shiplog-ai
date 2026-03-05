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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProvider || !repoFullName || !projectName) return;

    setLoading(true);
    setError(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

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
            className={`cursor-pointer transition-shadow hover:shadow-md ${
              selectedProvider === p.value ? "ring-2 ring-primary" : ""
            }`}
            onClick={() => setSelectedProvider(p.value)}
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
              {selectedProvider === "azure-devops"
                ? "Enter the repo path as org/project/repo"
                : "Enter the repo as owner/repo"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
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
              <div className="space-y-2">
                <Label htmlFor="repo">Repository</Label>
                <Input
                  id="repo"
                  value={repoFullName}
                  onChange={(e) => setRepoFullName(e.target.value)}
                  placeholder={
                    selectedProvider === "azure-devops"
                      ? "org/project/repo"
                      : "owner/repo"
                  }
                  required
                />
              </div>
              {error && <p className="text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={loading}>
                {loading ? "Creating..." : "Create Project"}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
