"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import type { Database, ChangelogItemType } from "@/lib/supabase/types";

type Entry = Database["public"]["Tables"]["changelog_entries"]["Row"];
type Item = Database["public"]["Tables"]["changelog_items"]["Row"];

const itemTypeColors: Record<ChangelogItemType, string> = {
  new: "bg-green-500",
  improved: "bg-blue-500",
  fixed: "bg-yellow-500",
  removed: "bg-red-500",
  security: "bg-purple-500",
};

export default function EntryEditorPage({
  params,
}: {
  params: Promise<{ id: string; entryId: string }>;
}) {
  const router = useRouter();
  const [entry, setEntry] = useState<Entry | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [versionTag, setVersionTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [projectId, setProjectId] = useState("");
  const [entryId, setEntryId] = useState("");

  useEffect(() => {
    params.then(({ id, entryId: eid }) => {
      setProjectId(id);
      setEntryId(eid);
    });
  }, [params]);

  useEffect(() => {
    if (!entryId) return;

    const supabase = createClient();

    async function load() {
      const { data: entryData } = await supabase
        .from("changelog_entries")
        .select("*")
        .eq("id", entryId)
        .single();

      if (entryData) {
        const e = entryData as unknown as Entry;
        setEntry(e);
        setTitle(e.title);
        setSummary(e.summary ?? "");
        setVersionTag(e.version_tag ?? "");
      }

      const { data: itemsData } = await supabase
        .from("changelog_items")
        .select("*")
        .eq("entry_id", entryId)
        .order("sort_order");

      if (itemsData) setItems(itemsData as unknown as Item[]);
    }

    load();
  }, [entryId]);

  async function handleSave() {
    if (!projectId || !entry) return;
    setSaving(true);

    const supabase = createClient();
    await supabase
      .from("changelog_entries")
      .update({
        title,
        summary,
        version_tag: versionTag || null,
      })
      .eq("id", entryId);

    setSaving(false);
  }

  async function handlePublish() {
    if (!projectId || !entry) return;
    setSaving(true);

    const supabase = createClient();
    await supabase
      .from("changelog_entries")
      .update({
        title,
        summary,
        version_tag: versionTag || null,
        status: "published" as const,
        published_at: new Date().toISOString(),
      })
      .eq("id", entryId);

    router.push(`/dashboard/projects/${projectId}`);
  }

  if (!entry) {
    return <div className="p-6">Loading...</div>;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Edit Entry</h1>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleSave} disabled={saving}>
            {saving ? "Saving..." : "Save Draft"}
          </Button>
          {entry.status === "draft" && (
            <Button onClick={handlePublish} disabled={saving}>
              Publish
            </Button>
          )}
        </div>
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="summary">Summary</Label>
            <Input
              id="summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="version">Version Tag</Label>
            <Input
              id="version"
              value={versionTag}
              onChange={(e) => setVersionTag(e.target.value)}
              placeholder="v1.0.0"
            />
          </div>
        </CardContent>
      </Card>

      <Separator />

      <div className="space-y-3">
        <h2 className="text-xl font-semibold">Changes</h2>
        {items.map((item) => (
          <Card key={item.id}>
            <CardHeader>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block h-3 w-3 rounded-full ${itemTypeColors[item.type]}`}
                />
                <Badge variant="outline">{item.type}</Badge>
                <CardTitle className="text-base">{item.title}</CardTitle>
                {item.pr_number && (
                  <span className="text-sm text-muted-foreground">
                    #{item.pr_number}
                  </span>
                )}
              </div>
            </CardHeader>
            {item.description && (
              <CardContent>
                <p className="text-sm text-muted-foreground">
                  {item.description}
                </p>
              </CardContent>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
