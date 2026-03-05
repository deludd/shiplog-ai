import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/types";

type Entry = Database["public"]["Tables"]["changelog_entries"]["Row"];

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const supabase = await createClient();

  const entriesResult = await supabase
    .from("changelog_entries")
    .select("id, title, summary, published_at, version_tag")
    .eq("project_id", projectId)
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .limit(5);

  const entries = entriesResult.data as unknown as Pick<
    Entry,
    "id" | "title" | "summary" | "published_at" | "version_tag"
  >[];

  const entriesJson = JSON.stringify(entries ?? []);
  const projectIdSafe = projectId.replace(/[^a-zA-Z0-9-]/g, "");

  const widgetScript = `
(function() {
  var ENTRIES = ${entriesJson};
  var PROJECT_ID = "${projectIdSafe}";
  var host = document.currentScript ? new URL(document.currentScript.src).origin : window.location.origin;

  // Create shadow DOM host
  var container = document.createElement('div');
  container.id = 'shiplog-widget-' + PROJECT_ID;
  container.style.cssText = 'position:fixed;bottom:20px;right:20px;z-index:9999;font-family:system-ui,sans-serif;';
  document.body.appendChild(container);

  var shadow = container.attachShadow({ mode: 'open' });

  var style = document.createElement('style');
  style.textContent = \`
    * { box-sizing: border-box; margin: 0; padding: 0; }
    .badge {
      background: #7c3aed;
      color: white;
      border-radius: 50%;
      width: 44px;
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 13px;
      font-weight: 600;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      transition: transform 0.2s;
    }
    .badge:hover { transform: scale(1.1); }
    .panel {
      position: fixed;
      bottom: 76px;
      right: 20px;
      width: 320px;
      max-height: 480px;
      background: white;
      border-radius: 12px;
      box-shadow: 0 8px 32px rgba(0,0,0,0.18);
      overflow: hidden;
      display: none;
      flex-direction: column;
    }
    .panel.open { display: flex; }
    .panel-header {
      padding: 16px;
      border-bottom: 1px solid #f0f0f0;
      font-weight: 600;
      font-size: 15px;
      color: #111;
    }
    .entries { overflow-y: auto; flex: 1; }
    .entry {
      padding: 12px 16px;
      border-bottom: 1px solid #f9f9f9;
    }
    .entry-title { font-size: 13px; font-weight: 600; color: #111; margin-bottom: 4px; }
    .entry-summary { font-size: 12px; color: #666; line-height: 1.4; }
    .entry-date { font-size: 11px; color: #999; margin-top: 4px; }
    .footer { padding: 10px 16px; border-top: 1px solid #f0f0f0; font-size: 11px; color: #999; text-align: center; }
    .footer a { color: #7c3aed; text-decoration: none; }
  \`;
  shadow.appendChild(style);

  var panel = document.createElement('div');
  panel.className = 'panel';
  var count = ENTRIES.length;
  panel.innerHTML = '<div class="panel-header">What\\'s New (' + count + ')</div>' +
    '<div class="entries">' +
    ENTRIES.map(function(e) {
      var date = e.published_at ? new Date(e.published_at).toLocaleDateString() : '';
      return '<div class="entry">' +
        '<div class="entry-title">' + (e.version_tag ? e.version_tag + ' \u2014 ' : '') + escapeHtml(e.title) + '</div>' +
        (e.summary ? '<div class="entry-summary">' + escapeHtml(e.summary) + '</div>' : '') +
        '<div class="entry-date">' + date + '</div>' +
        '</div>';
    }).join('') +
    '</div>' +
    '<div class="footer">Powered by <a href="' + host + '">ShipLog AI</a></div>';
  shadow.appendChild(panel);

  var badge = document.createElement('div');
  badge.className = 'badge';
  badge.textContent = count.toString();
  badge.title = "What's new";
  badge.onclick = function() { panel.classList.toggle('open'); };
  shadow.appendChild(badge);

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str || ''));
    return div.innerHTML;
  }
})();
`;

  return new Response(widgetScript, {
    headers: {
      "Content-Type": "application/javascript",
      "Cache-Control": "public, max-age=300",
    },
  });
}
