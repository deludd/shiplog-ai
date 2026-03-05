import { Badge } from "@/components/ui/badge";
import type { Database, ChangelogItemType } from "@/lib/supabase/types";

type Entry = Database["public"]["Tables"]["changelog_entries"]["Row"];
type Item = Database["public"]["Tables"]["changelog_items"]["Row"];

const itemTypeConfig: Record<
  ChangelogItemType,
  { label: string; className: string }
> = {
  new: { label: "New", className: "bg-green-500/10 text-green-600 border-green-500/20" },
  improved: { label: "Improved", className: "bg-blue-500/10 text-blue-600 border-blue-500/20" },
  fixed: { label: "Fixed", className: "bg-yellow-500/10 text-yellow-700 border-yellow-500/20" },
  removed: { label: "Removed", className: "bg-red-500/10 text-red-600 border-red-500/20" },
  security: { label: "Security", className: "bg-purple-500/10 text-purple-600 border-purple-500/20" },
};

export function EntryCard({
  entry,
  items,
}: {
  entry: Entry;
  items: Item[];
}) {
  const publishedDate = entry.published_at
    ? new Date(entry.published_at).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  const grouped = items.reduce(
    (acc, item) => {
      if (!acc[item.type]) acc[item.type] = [];
      acc[item.type].push(item);
      return acc;
    },
    {} as Record<ChangelogItemType, Item[]>
  );

  const order: ChangelogItemType[] = [
    "new",
    "improved",
    "fixed",
    "removed",
    "security",
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <h3 className="text-xl font-semibold">{entry.title}</h3>
          {entry.summary && (
            <p className="text-muted-foreground">{entry.summary}</p>
          )}
        </div>
        <div className="flex flex-shrink-0 flex-col items-end gap-1">
          {entry.version_tag && (
            <Badge variant="outline">{entry.version_tag}</Badge>
          )}
          {publishedDate && (
            <span className="text-sm text-muted-foreground">{publishedDate}</span>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {order.map((type) => {
          const typeItems = grouped[type];
          if (!typeItems?.length) return null;
          const config = itemTypeConfig[type];

          return (
            <div key={type} className="space-y-1.5">
              {typeItems.map((item) => (
                <div key={item.id} className="flex items-start gap-2.5">
                  <Badge
                    variant="outline"
                    className={`mt-0.5 shrink-0 text-xs ${config.className}`}
                  >
                    {config.label}
                  </Badge>
                  <div className="space-y-0.5">
                    <p className="text-sm font-medium">{item.title}</p>
                    {item.description && (
                      <p className="text-sm text-muted-foreground">
                        {item.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
