// Marrow connector for Claude (and other MCP clients).
// Remote MCP server over Streamable HTTP (JSON responses). Users sign in with their
// Marrow account through Supabase Auth's OAuth 2.1 server; every read runs with the
// user's own token, so Row Level Security only ever returns that user's meetings.
const SB_URL = Deno.env.get("SUPABASE_URL") ?? "https://lgqqfnxpvefjwcqyvmxw.supabase.co";
const ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const FN_URL = `${SB_URL}/functions/v1/marrow-mcp`;
const ISSUER = `${SB_URL}/auth/v1`;
const PUBLIC_URL = "https://mcp.marrow.team"; // relay on our own domain (shows the Marrow icon in Claude)
const ICON = "https://marrow.team/img/icon-512.png";
const VERSIONS = ["2025-06-18", "2025-03-26", "2024-11-05"];
const TABLE = "aveniq_cv_canvases";

const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, content-type, accept, mcp-session-id, mcp-protocol-version, last-event-id",
  "Access-Control-Expose-Headers": "WWW-Authenticate, Mcp-Session-Id",
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json", ...extra } });

const unauthorized = (base: string) =>
  json({ error: "unauthorized", error_description: "Sign in to Marrow to use this connector." }, 401, {
    "WWW-Authenticate": `Bearer realm="marrow", resource_metadata="${base}/.well-known/oauth-protected-resource"`,
  });

// ---------- auth ----------
type User = { id: string; email?: string };
async function userFor(token: string): Promise<User | null> {
  const r = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: `Bearer ${token}` } });
  if (!r.ok) return null;
  const u = await r.json();
  return u && u.id ? { id: u.id, email: u.email } : null;
}

// ---------- data ----------
type Item = { t?: string; o?: string[]; who?: string; due?: string; done?: boolean; priority?: string };
type Row = { id: string; title: string; notes: string; plan: any; comments: any[]; updated_at: string; created_at: string };

async function rows(token: string, extra = ""): Promise<Row[]> {
  const r = await fetch(`${SB_URL}/rest/v1/${TABLE}?select=id,title,notes,plan,comments,updated_at,created_at&order=updated_at.desc${extra}`, {
    headers: { apikey: ANON, Authorization: `Bearer ${token}` },
  });
  if (!r.ok) throw new Error(`Could not read meetings (${r.status})`);
  return await r.json();
}
const str = (v: unknown) => (v == null ? "" : typeof v === "string" ? v : typeof v === "object" ? String((v as any).name ?? (v as any).t ?? "") : String(v)).trim();
function list(P: any, ...keys: string[]): Item[] {
  if (!P || typeof P !== "object") return [];
  for (const k of keys) if (Array.isArray(P[k])) {
    return P[k].map((x: any) => (typeof x === "string" ? { t: x } : {
      t: str(x.t ?? x.task ?? x.text ?? x.label ?? x.title),
      o: Array.isArray(x.o) ? x.o.map(str).filter(Boolean) : [],
      who: str(x.who ?? x.owner), due: str(x.due), done: !!x.done, priority: str(x.priority),
    })).filter((x: Item) => x.t);
  }
  return [];
}
const plan = (r: Row) => ({
  decisions: list(r.plan, "d", "decisions"),
  tasks: list(r.plan, "a", "actions", "tasks"),
  blockers: list(r.plan, "b", "blockers", "risks"),
  summary: str(r.plan?.sum ?? r.plan?.summary),
});
const owner = (i: Item) => i.who || (i.o && i.o[0]) || "";
const day = (s: string) => new Date(s).toISOString().slice(0, 10);
const itemLine = (i: Item) => {
  const bits = [owner(i) && `owner: ${owner(i)}`, i.due && `due: ${i.due}`, i.priority && `priority: ${i.priority}`].filter(Boolean);
  return `${i.done ? "[x]" : "[ ]"} ${i.t}${bits.length ? ` (${bits.join(", ")})` : ""}`;
};
const clip = (s: string, n: number) => (s.length > n ? s.slice(0, n) + `\n…(${s.length - n} more characters)` : s);

function findRow(all: Row[], ref: string): Row | null {
  const q = ref.trim().toLowerCase();
  return all.find((r) => r.id === ref.trim()) ||
    all.find((r) => (r.title || "").toLowerCase() === q) ||
    all.find((r) => (r.title || "").toLowerCase().includes(q)) || null;
}

function meetingText(r: Row): string {
  const p = plan(r);
  const out = [`# ${r.title || "Untitled meeting"}`, `id: ${r.id}`, `last updated: ${day(r.updated_at)} · created: ${day(r.created_at)}`];
  if (p.summary) out.push("", "## Summary", p.summary);
  out.push("", "## Decided", ...(p.decisions.length ? p.decisions.map((d) => `- ${d.t}`) : ["(none recorded)"]));
  out.push("", "## Who does what", ...(p.tasks.length ? p.tasks.map((t) => `- ${itemLine(t)}`) : ["(no tasks recorded)"]));
  out.push("", "## Blocking", ...(p.blockers.length ? p.blockers.map((b) => `- ${b.t}`) : ["(nothing blocking)"]));
  const cm = (Array.isArray(r.comments) ? r.comments : []).filter((c: any) => c && !c.x && str(c.t));
  if (cm.length) out.push("", "## Comments", ...cm.slice(-20).map((c: any) => `- ${str(c.n) || "Someone"}: ${str(c.t)}${c.q ? ` (on: "${str(c.q).slice(0, 120)}")` : ""}`));
  out.push("", "## Meeting notes / transcript", clip(r.notes || "(empty)", 30000));
  return out.join("\n");
}

// ---------- tools ----------
const RO = { readOnlyHint: true, openWorldHint: false };
const TOOLS = [
  {
    name: "list_meetings",
    title: "List meetings",
    description: "List the user's Marrow meetings (newest first) with date, open tasks and blockers. Use this to find a meeting before reading it.",
    inputSchema: { type: "object", properties: {
      limit: { type: "integer", minimum: 1, maximum: 50, description: "How many meetings to return (default 15)." },
      since: { type: "string", description: "Only meetings updated on or after this date (YYYY-MM-DD)." },
    } },
    annotations: { title: "List meetings", ...RO },
  },
  {
    name: "get_meeting",
    title: "Read a meeting",
    description: "Read one Marrow meeting in full: summary, what was decided, who does what (owners, due dates, done or not), what is blocking, comments, and the notes/transcript. Pass the meeting id from list_meetings, or its title (partial match).",
    inputSchema: { type: "object", properties: { meeting: { type: "string", description: "Meeting id or title." } }, required: ["meeting"] },
    annotations: { title: "Read a meeting", ...RO },
  },
  {
    name: "search_meetings",
    title: "Search meetings",
    description: "Search across all of the user's Marrow meetings (titles, notes, decisions, tasks, blockers) for a word or phrase, e.g. a client name, a topic or a person. Returns the matching lines with the meeting they came from.",
    inputSchema: { type: "object", properties: { query: { type: "string", description: "Word or phrase to look for." } }, required: ["query"] },
    annotations: { title: "Search meetings", ...RO },
  },
  {
    name: "list_tasks",
    title: "Tasks from meetings",
    description: "List tasks from the user's Marrow meetings across all meetings: what needs doing, who owns it, when it is due, and which meeting it came from. Optionally filter by owner name.",
    inputSchema: { type: "object", properties: {
      owner: { type: "string", description: "Only tasks owned by this person (name as written in Marrow)." },
      include_done: { type: "boolean", description: "Include finished tasks (default false)." },
    } },
    annotations: { title: "Tasks from meetings", ...RO },
  },
];

async function callTool(name: string, a: any, token: string): Promise<string> {
  if (name === "list_meetings") {
    const lim = Math.min(50, Math.max(1, Number(a?.limit) || 15));
    const since = /^\d{4}-\d{2}-\d{2}$/.test(a?.since ?? "") ? `&updated_at=gte.${a.since}` : "";
    const rs = await rows(token, `&limit=${lim}${since}`);
    if (!rs.length) return "No meetings found in this Marrow account yet. Meetings appear here once they are saved while signed in at https://marrow.team.";
    return rs.map((r) => {
      const p = plan(r);
      return `- ${r.title || "Untitled meeting"} — ${day(r.updated_at)} · ${p.tasks.filter((t) => !t.done).length} open tasks · ${p.decisions.length} decisions · ${p.blockers.length} blockers (id: ${r.id})`;
    }).join("\n");
  }
  if (name === "get_meeting") {
    const ref = str(a?.meeting);
    if (!ref) return "Please say which meeting (id or title).";
    const all = await rows(token, "&limit=200");
    const r = findRow(all, ref);
    if (!r) return `No meeting matched "${ref}". Meetings: ${all.slice(0, 15).map((x) => x.title || "Untitled").join("; ") || "none"}.`;
    return meetingText(r);
  }
  if (name === "search_meetings") {
    const q = str(a?.query).toLowerCase();
    if (!q) return "Please give something to search for.";
    const all = await rows(token, "&limit=200");
    const hits: string[] = [];
    for (const r of all) {
      const p = plan(r);
      const lines = [
        ...(r.title ? [`title: ${r.title}`] : []), ...(p.summary ? [`summary: ${p.summary}`] : []),
        ...p.decisions.map((d) => `decided: ${d.t}`), ...p.tasks.map((t) => `task: ${itemLine(t)}`),
        ...p.blockers.map((b) => `blocking: ${b.t}`), ...(r.notes || "").split(/\n+/).map((l) => `notes: ${l.trim()}`),
      ].filter((l) => l.toLowerCase().includes(q));
      if (lines.length) hits.push(`## ${r.title || "Untitled meeting"} (${day(r.updated_at)}, id: ${r.id})\n${lines.slice(0, 12).map((l) => `- ${l.slice(0, 400)}`).join("\n")}`);
      if (hits.length >= 15) break;
    }
    return hits.length ? hits.join("\n\n") : `Nothing in your meetings mentions "${a.query}".`;
  }
  if (name === "list_tasks") {
    const who = str(a?.owner).toLowerCase().replace(/^@/, "");
    const all = await rows(token, "&limit=200");
    const out: string[] = [];
    for (const r of all) {
      const ts = plan(r).tasks.filter((t) => (a?.include_done || !t.done) &&
        (!who || owner(t).toLowerCase().includes(who) || (t.o || []).some((x) => x.toLowerCase().includes(who))));
      if (ts.length) out.push(`## ${r.title || "Untitled meeting"} (${day(r.updated_at)})\n${ts.map((t) => `- ${itemLine(t)}`).join("\n")}`);
    }
    return out.length ? out.join("\n\n") : (who ? `No ${a?.include_done ? "" : "open "}tasks owned by "${a.owner}".` : "No open tasks in your meetings.");
  }
  throw new Error(`Unknown tool: ${name}`);
}

// ---------- JSON-RPC ----------
async function handle(msg: any, token: string): Promise<any | null> {
  const { id, method, params } = msg ?? {};
  const ok = (result: unknown) => ({ jsonrpc: "2.0", id, result });
  const err = (code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });
  if (id === undefined || id === null) return null; // notification
  try {
    switch (method) {
      case "initialize": {
        const want = params?.protocolVersion;
        return ok({
          protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "marrow", title: "Marrow", version: "1.1.0", websiteUrl: "https://marrow.team", icons: [{ src: ICON, mimeType: "image/png", sizes: ["512x512"] }] },
          instructions: "Marrow is the user's team meeting workspace. Use these tools to answer questions about their meetings: what was decided, who owns which task, deadlines, blockers, and what was said. Find meetings with list_meetings or search_meetings, then read one with get_meeting. Quote what the meeting actually says; do not invent decisions or owners.",
        });
      }
      case "ping": return ok({});
      case "tools/list": return ok({ tools: TOOLS });
      case "tools/call": {
        try {
          const text = await callTool(params?.name, params?.arguments ?? {}, token);
          return ok({ content: [{ type: "text", text }], isError: false });
        } catch (e) {
          return ok({ content: [{ type: "text", text: `Error: ${(e as Error).message}` }], isError: true });
        }
      }
      case "resources/list": return ok({ resources: [] });
      case "prompts/list": return ok({ prompts: [] });
      default: return err(-32601, `Method not found: ${method}`);
    }
  } catch (e) {
    return err(-32603, (e as Error).message);
  }
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  // Requests that come through mcp.marrow.team are forwarded to /marrow-mcp/via-mcp/...
  const base = url.pathname.includes("/via-mcp") ? PUBLIC_URL : FN_URL;
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (url.pathname.endsWith("/.well-known/oauth-protected-resource")) {
    return json({
      resource: base,
      authorization_servers: [ISSUER],
      bearer_methods_supported: ["header"],
      scopes_supported: ["email"],
      resource_name: "Marrow",
      resource_documentation: "https://marrow.team/claude",
    });
  }
  if (req.method === "GET") {
    if (url.searchParams.has("check")) { // public setup check: is the OAuth server switched on?
      const r = await fetch(`${SB_URL}/.well-known/oauth-authorization-server/auth/v1`);
      const t = await r.text();
      let d: any = null; try { d = JSON.parse(t); } catch { /* not json */ }
      return json({ oauth_status: r.status, authorization_endpoint: d?.authorization_endpoint ?? null, registration_endpoint: d?.registration_endpoint ?? null, raw: d ? undefined : t.slice(0, 300) });
    }
    if ((req.headers.get("accept") ?? "").includes("text/event-stream")) return new Response("SSE stream not supported", { status: 405, headers: { ...CORS, Allow: "POST" } });
    if ((req.headers.get("accept") ?? "").includes("text/html")) {
      return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Marrow connector</title><link rel="icon" type="image/png" sizes="512x512" href="${ICON}"><link rel="apple-touch-icon" href="${ICON}"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="font-family:system-ui,sans-serif;max-width:560px;margin:60px auto;padding:0 20px;color:#17261d"><img src="${ICON}" width="64" height="64" alt="Marrow" style="border-radius:16px"><h1>Marrow connector</h1><p>Add this address as a custom connector in Claude to ask about your Marrow meetings:</p><p><code>${base}</code></p><p><a href="https://marrow.team/claude">How to connect</a></p></body></html>`, { headers: { ...CORS, "Content-Type": "text/html; charset=utf-8" } });
    }
    return json({ name: "Marrow MCP server", info: "Add this URL as a custom connector in Claude: " + base, docs: "https://marrow.team/claude" });
  }
  if (req.method === "DELETE") return new Response(null, { status: 204, headers: CORS });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: CORS });

  const auth = req.headers.get("authorization") ?? "";
  const token = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!token || token === ANON) return unauthorized(base);
  const user = await userFor(token);
  if (!user) return unauthorized(base);

  let body: any;
  try { body = await req.json(); } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400); }
  if (Array.isArray(body)) {
    const res = (await Promise.all(body.map((m) => handle(m, token)))).filter(Boolean);
    return res.length ? json(res) : new Response(null, { status: 202, headers: CORS });
  }
  const res = await handle(body, token);
  return res ? json(res) : new Response(null, { status: 202, headers: CORS });
});
