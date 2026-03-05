import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Plus, Sparkles } from "lucide-react";
import { GenerateButton } from "./generate-button";

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const projectResult = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .single();

  const project = projectResult.data as unknown as Database["public"]["Tables"]["projects"]["Row"] | null;
  if (!project) notFound();

  const entriesResult = await supabase
    .from("changelog_entries")
    .select("*")
    .eq("project_id", id)
    .order("created_at", { ascending: false });
  const entries = entriesResult.data as unknown as Database["public"]["Tables"]["changelog_entries"]["Row"][] | null;

  const statusColors = {
    draft: "secondary",
    published: "default",
    archived: "outline",
  } as const;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{project.name}</h1>
          <p className="text-muted-foreground">{project.repo_full_name}</p>
        </div>
        <div className="flex gap-2">
          <GenerateButton projectId={project.id} />
        </div>
      </div>

      <Separator />

      <div>
        <h2 className="mb-4 text-xl font-semibold">Changelog Entries</h2>
        {entries && entries.length > 0 ? (
          <div className="space-y-3">
            {entries.map((entry) => (
              <Link
                key={entry.id}
                href={`/dashboard/projects/${id}/entries/${entry.id}`}
              >
                <Card className="transition-shadow hover:shadow-md">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base">
                        {entry.title}
                      </CardTitle>
                      <div className="flex items-center gap-2">
                        {entry.version_tag && (
                          <Badge variant="outline">{entry.version_tag}</Badge>
                        )}
                        <Badge variant={statusColors[entry.status]}>
                          {entry.status}
                        </Badge>
                      </div>
                    </div>
                    {entry.summary && (
                      <CardDescription>{entry.summary}</CardDescription>
                    )}
                  </CardHeader>
                </Card>
              </Link>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center gap-4 py-12 text-center">
              <Sparkles className="h-8 w-8 text-muted-foreground" />
              <p className="text-muted-foreground">
                No changelog entries yet. Generate your first one!
              </p>
              <GenerateButton projectId={project.id} />
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
