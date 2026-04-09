import "jsr:@supabase/functions-js/edge-runtime.d.ts";

// ─────────────────────────────────────────────────────────────
// room-brain — DeepSeek-backed semantic service for rooms app
// Actions:
//   • tag     → generate tags + summary for a single room
//   • cluster → group rooms into 2-6 theme clusters
//   • match   → find the best existing room for a user query,
//               or suggest a clean title for a new one
// ─────────────────────────────────────────────────────────────

const DEEPSEEK_KEY = Deno.env.get("DEEPSEEK_KEY") ?? "";
const DEEPSEEK_URL = "https://api.deepseek.com/v1/chat/completions";
const MODEL = "deepseek-chat";
const DEEPSEEK_TIMEOUT_MS = 12_000;
const ROOM_POOL_CAP = 80; // keep prompt bounded; scale via pgvector later

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

type DeepseekOpts = {
  temperature?: number;
  max_tokens?: number;
  jsonMode?: boolean;
};

async function callDeepseek(prompt: string, opts: DeepseekOpts = {}): Promise<string> {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), DEEPSEEK_TIMEOUT_MS);
  try {
    const res = await fetch(DEEPSEEK_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${DEEPSEEK_KEY}`,
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: "user", content: prompt }],
        temperature: opts.temperature ?? 0.2,
        max_tokens: opts.max_tokens ?? 300,
        response_format: opts.jsonMode ? { type: "json_object" } : undefined,
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`deepseek ${res.status}: ${text.slice(0, 200)}`);
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? "";
  } finally {
    clearTimeout(t);
  }
}

function extractJson<T>(raw: string, start: "{" | "[", fallback: T): T {
  const end = start === "{" ? "}" : "]";
  const i = raw.indexOf(start);
  const j = raw.lastIndexOf(end);
  if (i === -1 || j === -1 || j < i) return fallback;
  try {
    return JSON.parse(raw.slice(i, j + 1)) as T;
  } catch {
    return fallback;
  }
}

// ─────────────────────────────────────────────────────────────
// Actions
// ─────────────────────────────────────────────────────────────

async function actionTag(title: string, body: string) {
  const prompt = `You are a knowledge indexer. Given a room title and body, return JSON only:
{"tags":["tag1","tag2","tag3"],"summary":"one line summary under 80 chars"}

Rules:
- Max 5 tags, lowercase, single words or short phrases
- Tags capture the CORE topic, avoid obvious words
- Summary is one declarative sentence, <= 80 chars

Title: ${title}
Body: ${(body || "").slice(0, 1000)}`;

  const raw = await callDeepseek(prompt, { temperature: 0.2, max_tokens: 200, jsonMode: true });
  return extractJson(raw, "{", { tags: [] as string[], summary: "" });
}

async function actionCluster(rooms: Array<{ title?: string; tags?: string[]; summary?: string; body?: string }>) {
  const pool = (rooms || []).slice(0, ROOM_POOL_CAP);
  const roomList = pool
    .map((r) => `- "${r.title}" [${(r.tags || []).join(", ")}]: ${r.summary || (r.body || "").slice(0, 60)}`)
    .join("\n");

  const prompt = `You are a semantic organizer. Group these rooms into 2-6 theme clusters. Return JSON only:
[{"name":"cluster name","description":"one line","room_titles":["title1","title2"]}]

Rules:
- Lowercase cluster names, short topical phrases
- Every room appears in exactly one cluster
- No explanation outside the JSON array

Rooms:
${roomList}`;

  const raw = await callDeepseek(prompt, { temperature: 0.3, max_tokens: 600 });
  return extractJson<unknown[]>(raw, "[", []);
}

type MatchResult = {
  match: string | null;
  confidence: number;
  reason?: string;
  suggested_title?: string;
};

async function actionMatch(query: string, rooms: Array<{ title?: string; tags?: string[]; summary?: string }>): Promise<MatchResult> {
  const q = (query || "").trim();
  if (!q) return { match: null, confidence: 0, reason: "empty query" };

  const pool = (rooms || []).slice(0, ROOM_POOL_CAP);

  // No rooms yet — just generate a clean title for the first room
  if (pool.length === 0) {
    const prompt = `A user shared a thought. Generate a short, lowercase, topical room title (2-5 words) that captures the CORE topic of the thought. Return JSON only:
{"title":"short lowercase title"}

Thought: "${q}"`;
    const raw = await callDeepseek(prompt, { temperature: 0.3, max_tokens: 60, jsonMode: true });
    const parsed = extractJson(raw, "{", { title: "" });
    return { match: null, confidence: 0, suggested_title: sanitizeTitle(parsed.title) };
  }

  const roomList = pool
    .map((r, i) => `${i + 1}. "${r.title}" [${(r.tags || []).join(", ")}] — ${(r.summary || "").slice(0, 120)}`)
    .join("\n");

  const prompt = `You are a semantic room matcher for a collaborative thinking network. A user shared a thought. Find the SINGLE existing room whose core topic best captures 80% or more of the user's thought.

Return JSON only in this exact shape:
{"match":"exact title from list or null","confidence":0.0,"reason":"brief why","suggested_title":"short lowercase title if no match"}

Rules:
- Match on shared TOPIC and INTENT, not keywords
- "i want a world without sadness" and "depression" → same topic (high confidence)
- "ship apps fast" and "productivity" → loosely related (medium confidence)
- "pasta recipe" and "depression" → unrelated (null)
- Only return a match if confidence >= 0.80
- If confidence < 0.80, set match to null AND provide suggested_title (2-5 words, lowercase, topical, captures core of thought)
- Return the EXACT title string copied from the list — never paraphrase
- No explanation outside the JSON

User thought: "${q}"

Existing rooms:
${roomList}`;

  const raw = await callDeepseek(prompt, { temperature: 0.1, max_tokens: 220, jsonMode: true });
  const parsed = extractJson<MatchResult>(raw, "{", { match: null, confidence: 0, reason: "parse failed" });

  // Server-side integrity: ensure match exists in the pool
  if (parsed.match) {
    const found = pool.find((r) => r.title === parsed.match);
    if (!found) {
      parsed.match = null;
      parsed.reason = (parsed.reason || "") + " [hallucinated title dropped]";
    }
  }
  // Server-side gate: enforce confidence threshold
  if ((parsed.confidence ?? 0) < 0.8) {
    parsed.match = null;
  }
  // Normalize suggested_title
  if (parsed.suggested_title) parsed.suggested_title = sanitizeTitle(parsed.suggested_title);
  // Ensure suggestion exists when we're creating
  if (!parsed.match && !parsed.suggested_title) {
    parsed.suggested_title = sanitizeTitle(q.split(/\s+/).slice(0, 4).join(" "));
  }

  return parsed;
}

function sanitizeTitle(s: string): string {
  return (s || "")
    .toLowerCase()
    .replace(/["'`]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 60);
}

// ─────────────────────────────────────────────────────────────
// Router
// ─────────────────────────────────────────────────────────────

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method not allowed" }, 405);
  if (!DEEPSEEK_KEY) return json({ error: "deepseek key not configured" }, 500);

  let payload: Record<string, unknown>;
  try {
    payload = await req.json();
  } catch {
    return json({ error: "invalid json body" }, 400);
  }

  const action = payload.action as string | undefined;

  try {
    if (action === "tag") {
      const result = await actionTag(payload.title as string, (payload.body as string) || "");
      return json(result);
    }
    if (action === "cluster") {
      // deno-lint-ignore no-explicit-any
      const result = await actionCluster((payload.rooms as any) || []);
      return json(result);
    }
    if (action === "match") {
      const result = await actionMatch(
        (payload.query as string) || "",
        // deno-lint-ignore no-explicit-any
        (payload.rooms as any) || [],
      );
      return json(result);
    }
    return json({ error: "unknown action" }, 400);
  } catch (e) {
    console.error("room-brain error:", e);
    return json({ error: "brain error", detail: String(e) }, 500);
  }
});
