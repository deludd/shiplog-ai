import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Timeline } from "@/components/changelog/timeline";
import { SubscribeForm } from "@/components/changelog/subscribe-form";
import { Separator } from "@/components/ui/separator";
import type { Database } from "@/lib/supabase/types";

type Project = Database["public"]["Tables"]["projects"]["Row"];
type Entry = Database["public"]["Tables"]["changelog_entries"]["Row"];
type Item = Database["public"]["Tables"]["changelog_items"]["Row"];

export default async function PublicChangelogPage({
  params,
}: {
  params: Promise<{ org: string; project: string }>;
}) {
  const { org, project: projectSlug } = await params;
  const supabase = await createClient();

  // Find project by slug (we use slug as org/project)
  const projectResult = await supabase
    .from("projects")
    .select("*")
    .eq("slug", projectSlug)
    .eq("is_public", true)
    .single();

  const project = projectResult.data as unknown as Project | null;
  if (!project) notFound();

  const entriesResult = await supabase
    .from("changelog_entries")
    .select("*")
    .eq("project_id", project.id)
    .eq("status", "published")
    .order("published_at", { ascending: false });

  const entriesData = entriesResult.data as unknown as Entry[] | null;
  const entries = entriesData ?? [];

  // Fetch items for all entries
  const entryIds = entries.map((e) => e.id);
  const itemsResult = entryIds.length
    ? await supabase
        .from("changelog_items")
        .select("*")
        .in("entry_id", entryIds)
        .order("sort_order")
    : { data: [] };

  const allItems = itemsResult.data as unknown as Item[];

  const timelineEntries = entries.map((entry) => ({
    entry,
    items: allItems.filter((item) => item.entry_id === entry.id),
  }));

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto max-w-3xl px-4 py-8">
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">{org}</p>
            <h1 className="text-3xl font-bold">{project.name} Changelog</h1>
            <p className="text-muted-foreground">
              Latest updates and improvements
            </p>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8">
        <div className="grid gap-8 lg:grid-cols-[1fr_250px]">
          <div>
            <Timeline entries={timelineEntries} />
          </div>

          <aside className="space-y-6 lg:sticky lg:top-8 lg:self-start">
            <div className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Stay updated</h2>
              <p className="mb-3 text-sm text-muted-foreground">
                Get notified when new releases are published.
              </p>
              <SubscribeForm projectId={project.id} />
            </div>
          </aside>
        </div>
      </main>

      <footer className="border-t">
        <div className="mx-auto max-w-3xl px-4 py-4 text-center text-sm text-muted-foreground">
          Powered by{" "}
          <a href="/" className="font-medium underline underline-offset-4">
            ShipLog AI
          </a>
        </div>
      </footer>
    </div>
  );
}
