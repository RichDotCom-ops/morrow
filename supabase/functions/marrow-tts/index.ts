import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import postgres from "npm:postgres@3.4.4";

// Marrow's spoken voice in calls: text to speech on the server (Groq, Canopy Labs Orpheus, natural female voice).
// Limits: 12 lines a minute per IP, plus a daily cap per person and for everyone, so the key can't be drained.
const ALLOW = [
  "https://richdotcom-ops.github.io",
  "https://marrow.team",
  "https://www.marrow.team",
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5500",
];
const MODEL = "canopylabs/orpheus-v1-english";
const VOICES = ["hannah", "autumn", "diana"];
const LIMIT_USER = 200, LIMIT_GUEST = 40, LIMIT_ALL = 5000;
const hits = new Map<string, number[]>();
let cachedKey = "";
let lastKeyErr = "";

function cors(origin: string) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
function json(body: unknown, status: number, origin: string) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } });
}
const db = () => { const url = Deno.env.get("SUPABASE_DB_URL"); return url ? postgres(url, { max: 1, prepare: false, idle_timeout: 5, connect_timeout: 8 }) : null; };
async function getKey(): Promise<string> {
  const env = Deno.env.get("GROQ_API_KEY");
  if (env) return env;
  if (cachedKey) return cachedKey;
  const sql = db();
  if (!sql) { lastKeyErr = "no db url"; return ""; }
  try {
    const rows = await sql`select value from public.aveniq_cv_secrets where name = 'groq_api_key' limit 1`;
    cachedKey = rows?.[0]?.value ?? "";
    if (!cachedKey) lastKeyErr = "row not found";
  } catch (e) { lastKeyErr = "db: " + String(e).slice(0, 140); }
  finally { try { await sql.end({ timeout: 2 }); } catch (_e) { /* ignore */ } }
  return cachedKey;
}
// The gateway has already checked the token's signature (verify_jwt), so reading the claims is safe here.
function whoIs(req: Request, ip: string): { who: string; limit: number } {
  try {
    const tok = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const claims = JSON.parse(atob((tok.split(".")[1] || "").replace(/-/g, "+").replace(/_/g, "/")));
    if (claims?.role === "authenticated" && typeof claims.sub === "string") return { who: "tts:u:" + claims.sub, limit: LIMIT_USER };
  } catch (_e) { /* guest */ }
  return { who: "tts:ip:" + ip.slice(0, 45), limit: LIMIT_GUEST };
}
async function take(who: string, limit: number): Promise<boolean> {
  const sql = db();
  if (!sql) return true;
  try {
    const mine = await sql`insert into public.morrow_ai_usage (day, who, n) values (current_date, ${who}, 1)
      on conflict (day, who) do update set n = public.morrow_ai_usage.n + 1 returning n`;
    const all = await sql`insert into public.morrow_ai_usage (day, who, n) values (current_date, 'tts:*', 1)
      on conflict (day, who) do update set n = public.morrow_ai_usage.n + 1 returning n`;
    return Number(mine?.[0]?.n ?? 1) <= limit && Number(all?.[0]?.n ?? 1) <= LIMIT_ALL;
  } catch (e) { console.error("usage:", String(e).slice(0, 120)); return true; }
  finally { try { await sql.end({ timeout: 2 }); } catch (_e) { /* ignore */ } }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") || "";
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(ALLOW.includes(origin) ? origin : ALLOW[0]) });
  if (!ALLOW.includes(origin)) return json({ ok: false, error: "origin not allowed" }, 403, ALLOW[0]);
  if (req.method !== "POST") return json({ ok: false, error: "POST only" }, 405, origin);

  const ip = (req.headers.get("x-forwarded-for") || "x").split(",")[0].trim();
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= 12) return json({ ok: false, error: "slow down" }, 429, origin);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();

  let body: any;
  try { body = await req.json(); } catch { return json({ ok: false, error: "bad json" }, 400, origin); }
  const text = String(body?.text ?? "").replace(/[\[\]<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 400);
  if (!text) return json({ ok: false, error: "no text" }, 400, origin);
  const want = String(body?.voice ?? "hannah");
  const voices = [want, ...VOICES.filter((v) => v !== want)].filter((v) => VOICES.includes(v));

  const me = whoIs(req, ip);
  if (!(await take(me.who, me.limit))) return json({ ok: false, error: "limit" }, 429, origin);

  const key = await getKey();
  if (!key) { console.error("key lookup failed:", lastKeyErr); return json({ ok: false, error: "ai not configured" }, 500, origin); }

  let lastErr = "";
  for (const voice of voices) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch("https://api.groq.com/openai/v1/audio/speech", {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ model: MODEL, voice, input: text, response_format: "wav" }),
        signal: ctl.signal,
      });
      clearTimeout(timer);
      if (!r.ok) { lastErr = `${voice}: ${r.status} ${(await r.text()).slice(0, 200)}`; if (r.status === 400 || r.status === 404) continue; break; }
      const buf = await r.arrayBuffer();
      return new Response(buf, { status: 200, headers: { ...cors(origin), "Content-Type": "audio/wav", "Cache-Control": "no-store", "X-Voice": voice } });
    } catch (e) {
      clearTimeout(timer);
      lastErr = `${voice}: ${String(e).slice(0, 100)}`;
    }
  }
  console.error("tts failed:", lastErr);
  return json({ ok: false, error: "tts failed", detail: lastErr.slice(0, 240) }, 502, origin);
});
