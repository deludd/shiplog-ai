"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Sparkles, Loader2 } from "lucide-react";

type RangeMode = "last30" | "lastTag" | "custom" | "betweenTags";

interface TagOption {
  name: string;
  date: string;
}

export function GenerateButton({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Options
  const [branches, setBranches] = useState<string[]>([]);
  const [tags, setTags] = useState<TagOption[]>([]);
  const [loadingMeta, setLoadingMeta] = useState(false);

  // Selected values
  const [branch, setBranch] = useState<string>("");
  const [rangeMode, setRangeMode] = useState<RangeMode>("last30");
  const [sinceDate, setSinceDate] = useState("");
  const [untilDate, setUntilDate] = useState("");
  const [sinceTag, setSinceTag] = useState("");
  const [untilTag, setUntilTag] = useState("");

  useEffect(() => {
    if (!open) return;
    setLoadingMeta(true);
    setError(null);

    Promise.all([
      fetch("/api/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      }).then((r) => r.json()),
      fetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      }).then((r) => r.json()),
    ])
      .then(([branchData, tagData]) => {
        if (branchData.branches) setBranches(branchData.branches);
        if (tagData.tags) setTags(tagData.tags);
      })
      .catch(() => setError("Failed to load branches/tags"))
      .finally(() => setLoadingMeta(false));
  }, [open, projectId]);

  async function handleGenerate() {
    setLoading(true);
    setError(null);

    try {
      // Build params based on range mode
      const params: Record<string, string> = { projectId };
      if (branch) params.branch = branch;

      if (rangeMode === "last30") {
        const d = new Date();
        d.setDate(d.getDate() - 30);
        params.since = d.toISOString();
      } else if (rangeMode === "lastTag" && tags.length > 0) {
        params.since = tags[0].date;
      } else if (rangeMode === "custom") {
        if (sinceDate) params.since = new Date(sinceDate).toISOString();
        if (untilDate) params.until = new Date(untilDate).toISOString();
      } else if (rangeMode === "betweenTags") {
        const from = tags.find((t) => t.name === sinceTag);
        const to = tags.find((t) => t.name === untilTag);
        if (from) params.since = from.date;
        if (to) params.until = to.date;
      }

      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(params),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error ?? "Generation failed");
      }

      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Sparkles className="mr-2 h-4 w-4" />
          Generate Changelog
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Generate Changelog</DialogTitle>
          <DialogDescription>
            Select a branch and date range for generation.
          </DialogDescription>
        </DialogHeader>

        {loadingMeta ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <div className="space-y-4">
            {/* Branch */}
            <div className="space-y-2">
              <Label>Branch</Label>
              <Select value={branch} onValueChange={setBranch}>
                <SelectTrigger>
                  <SelectValue placeholder="Default branch" />
                </SelectTrigger>
                <SelectContent>
                  {branches.map((b) => (
                    <SelectItem key={b} value={b}>
                      {b}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Range mode */}
            <div className="space-y-2">
              <Label>Range</Label>
              <Select
                value={rangeMode}
                onValueChange={(v) => setRangeMode(v as RangeMode)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="last30">Last 30 days</SelectItem>
                  {tags.length > 0 && (
                    <SelectItem value="lastTag">
                      Since last tag ({tags[0]?.name})
                    </SelectItem>
                  )}
                  <SelectItem value="custom">Custom dates</SelectItem>
                  {tags.length >= 2 && (
                    <SelectItem value="betweenTags">Between tags</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {/* Custom dates */}
            {rangeMode === "custom" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label htmlFor="since">From</Label>
                  <Input
                    id="since"
                    type="date"
                    value={sinceDate}
                    onChange={(e) => setSinceDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="until">To</Label>
                  <Input
                    id="until"
                    type="date"
                    value={untilDate}
                    onChange={(e) => setUntilDate(e.target.value)}
                  />
                </div>
              </div>
            )}

            {/* Between tags */}
            {rangeMode === "betweenTags" && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>From tag</Label>
                  <Select value={sinceTag} onValueChange={setSinceTag}>
                    <SelectTrigger>
                      <SelectValue placeholder="Older tag" />
                    </SelectTrigger>
                    <SelectContent>
                      {tags.map((t) => (
                        <SelectItem key={t.name} value={t.name}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>To tag</Label>
                  <Select value={untilTag} onValueChange={setUntilTag}>
                    <SelectTrigger>
                      <SelectValue placeholder="Newer tag" />
                    </SelectTrigger>
                    <SelectContent>
                      {tags.map((t) => (
                        <SelectItem key={t.name} value={t.name}>
                          {t.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {error && <p className="text-sm text-destructive">{error}</p>}

            <Button
              onClick={handleGenerate}
              disabled={loading}
              className="w-full"
            >
              {loading ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="mr-2 h-4 w-4" />
              )}
              {loading ? "Generating..." : "Generate"}
            </Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
