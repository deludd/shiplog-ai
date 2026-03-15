import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { ProjectCard } from "@/components/dashboard/project-card";
import type { Database } from "@/lib/supabase/types";
import { Plus } from "lucide-react";

type Project = Database["public"]["Tables"]["projects"]["Row"];

export default async function ProjectsPage() {
  const supabase = await createClient();
  const result = await supabase
    .from("projects")
    .select("*")
    .order("created_at", { ascending: false });
  const projects = result.data as unknown as Project[] | null;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Projects</h1>
        <Link href="/dashboard/projects/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Project
          </Button>
        </Link>
      </div>
      {projects && projects.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 rounded-lg border border-dashed p-12 text-center">
          <p className="text-muted-foreground">No projects yet</p>
          <Link href="/dashboard/projects/new">
            <Button>Connect your first repo</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
