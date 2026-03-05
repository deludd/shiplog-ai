import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { Database } from "@/lib/supabase/types";

type Project = Database["public"]["Tables"]["projects"]["Row"];

export function ProjectCard({ project }: { project: Project }) {
  const providerLabel = {
    github: "GitHub",
    "azure-devops": "Azure DevOps",
    gitlab: "GitLab",
  }[project.git_provider];

  return (
    <Link href={`/dashboard/projects/${project.id}`}>
      <Card className="transition-shadow hover:shadow-md">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{project.name}</CardTitle>
            <Badge variant="secondary">{providerLabel}</Badge>
          </div>
          <CardDescription>{project.repo_full_name}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            {project.is_public ? (
              <Badge variant="outline">Public</Badge>
            ) : (
              <Badge variant="outline">Private</Badge>
            )}
            {project.auto_generate && (
              <Badge variant="outline">Auto-generate</Badge>
            )}
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
