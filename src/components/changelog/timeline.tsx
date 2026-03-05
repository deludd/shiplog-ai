import { EntryCard } from "./entry-card";
import type { Database } from "@/lib/supabase/types";

type Entry = Database["public"]["Tables"]["changelog_entries"]["Row"];
type Item = Database["public"]["Tables"]["changelog_items"]["Row"];

interface TimelineEntry {
  entry: Entry;
  items: Item[];
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-muted-foreground">
          No changelog entries yet. Check back soon!
        </p>
      </div>
    );
  }

  return (
    <div className="relative space-y-0">
      {/* Vertical line */}
      <div className="absolute left-4 top-0 h-full w-px bg-border md:left-[1.125rem]" />

      <div className="space-y-8">
        {entries.map(({ entry, items }) => (
          <div key={entry.id} className="relative pl-12">
            {/* Timeline dot */}
            <div className="absolute left-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-primary bg-background">
              <div className="h-2.5 w-2.5 rounded-full bg-primary" />
            </div>
            <div className="rounded-lg border bg-card p-6 shadow-sm">
              <EntryCard entry={entry} items={items} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
